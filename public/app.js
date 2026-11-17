const $ = (selector) => document.querySelector(selector);

const ASSET_STATUS = { operational: 'Operational', under_maintenance: 'Under maintenance', out_of_service: 'Out of service' };
const WO_STATUS = { open: 'Open', in_progress: 'In progress', done: 'Done' };
const PRIORITY = { low: 'Low', medium: 'Medium', high: 'High' };

let assets = [];
let orders = [];
let messageTimer;

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function say(text, isError = false) {
  const box = $('#message');
  box.textContent = text;
  box.className = 'message' + (isError ? ' error' : '');
  box.hidden = false;
  clearTimeout(messageTimer);
  if (!isError) messageTimer = setTimeout(() => { box.hidden = true; }, 4000);
}

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch('/api' + path, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/auth/login') {
    showLogin();
    throw new Error('Please sign in again.');
  }
  if (!res.ok) {
    const fields = data.fields ? ' ' + Object.entries(data.fields).map(([k, v]) => `${k}: ${v[0]}`).join('; ') : '';
    throw new Error((data.error || 'Something went wrong. Please try again.') + fields);
  }
  return data;
}

// Ignores a second tap while the first action is still running.
async function guarded(button, task) {
  if (!button || button.dataset.busy) return;
  button.dataset.busy = '1';
  button.disabled = true;
  try {
    await task();
  } catch (err) {
    say(err.message, true);
  } finally {
    delete button.dataset.busy;
    button.disabled = false;
  }
}

function showLogin() {
  $('#boot').hidden = true;
  $('#app-view').hidden = true;
  $('#login-view').hidden = false;
  $('#logout').hidden = true;
}

async function showApp() {
  $('#boot').hidden = true;
  $('#login-view').hidden = true;
  $('#app-view').hidden = false;
  $('#logout').hidden = false;
  await refresh();
}

async function refresh() {
  [assets, orders] = await Promise.all([api('/assets'), api('/work-orders')]);
  renderAssets();
  renderOrders();
}

// Drafts survive the back button, a refresh or a dropped connection (session only).
function keepDraft(form, key) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || '{}');
    for (const [name, value] of Object.entries(saved)) if (form.elements[name]) form.elements[name].value = value;
  } catch { /* storage unavailable: carry on without drafts */ }
  form.addEventListener('input', () => {
    try { sessionStorage.setItem(key, JSON.stringify(Object.fromEntries(new FormData(form)))); } catch { /* ignore */ }
  });
}

function clearDraft(form, key) {
  form.reset();
  try { sessionStorage.removeItem(key); } catch { /* ignore */ }
}

function renderAssets() {
  const select = $('#wo-asset');
  const keep = select.value;
  select.innerHTML = '<option value="">Choose an asset</option>' +
    assets.map((a) => `<option value="${esc(a._id)}">${esc(a.tag)} - ${esc(a.name)}</option>`).join('');
  try { select.value = keep || JSON.parse(sessionStorage.getItem('mt_draft_wo') || '{}').asset || ''; } catch { select.value = keep; }

  const box = $('#assets');
  if (!assets.length) { box.innerHTML = '<p class="empty">No assets yet. Add one above.</p>'; return; }
  box.innerHTML = assets.map((a) => `
    <article class="item">
      <h3>${esc(a.name)} (${esc(a.tag)})</h3>
      <p class="meta">${esc(a.location || 'No location')}</p>
      <div class="actions">
        <label class="sr" for="st-${esc(a._id)}">Status for ${esc(a.name)}</label>
        <select id="st-${esc(a._id)}" data-asset-status="${esc(a._id)}">
          ${Object.entries(ASSET_STATUS).map(([v, t]) => `<option value="${v}"${a.status === v ? ' selected' : ''}>${t}</option>`).join('')}
        </select>
        <button class="btn danger" type="button" data-del-asset="${esc(a._id)}">Delete</button>
      </div>
    </article>`).join('');
}

function isOverdue(order) {
  return order.status !== 'done' && new Date(order.dueDate) < new Date();
}

function renderOrders() {
  const open = orders.filter((o) => o.status !== 'done').length;
  const late = orders.filter(isOverdue).length;
  $('#summary').textContent = `${assets.length} assets, ${open} open work orders, ${late} overdue.`;

  const status = $('#filter-status').value;
  const onlyLate = $('#filter-overdue').checked;
  const shown = orders.filter((o) => (!status || o.status === status) && (!onlyLate || isOverdue(o)));

  const box = $('#orders');
  if (!shown.length) { box.innerHTML = '<p class="empty">No work orders to show.</p>'; return; }
  box.innerHTML = shown.map((o) => `
    <article class="item">
      <h3>${esc(o.title)}</h3>
      <p class="meta">
        ${esc(o.asset ? `${o.asset.tag} - ${o.asset.name}` : 'Unknown asset')} |
        ${PRIORITY[o.priority]} priority | ${WO_STATUS[o.status]} |
        Due ${new Date(o.dueDate).toLocaleDateString('en-GB')}
        ${isOverdue(o) ? '<span class="tag-overdue"> | Overdue</span>' : ''}
      </p>
      ${o.description ? `<p>${esc(o.description)}</p>` : ''}
      <div class="actions">
        ${o.status === 'open' ? `<button class="btn secondary" type="button" data-wo="${esc(o._id)}" data-action="in_progress">Start</button>` : ''}
        ${o.status !== 'done' ? `<button class="btn" type="button" data-wo="${esc(o._id)}" data-action="done">Mark done</button>` : ''}
        ${o.status === 'done' ? `<button class="btn secondary" type="button" data-wo="${esc(o._id)}" data-action="open">Reopen</button>` : ''}
        <button class="btn danger" type="button" data-wo="${esc(o._id)}" data-action="delete">Delete</button>
      </div>
    </article>`).join('');
}

$('#login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  guarded(e.submitter, async () => {
    await api('/auth/login', { method: 'POST', body: JSON.stringify({ password: $('#password').value }) });
    $('#password').value = '';
    say('Signed in.');
    await showApp();
  });
});

$('#logout').addEventListener('click', (e) => guarded(e.currentTarget, async () => {
  await api('/auth/logout', { method: 'POST' });
  showLogin();
}));

$('#asset-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  guarded(e.submitter, async () => {
    await api('/assets', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    clearDraft(form, 'mt_draft_asset');
    await refresh();
    say('Asset added.');
  });
});

$('#wo-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  guarded(e.submitter, async () => {
    const body = Object.fromEntries(new FormData(form));
    body.dueDate = new Date(body.dueDate + 'T23:59:59').toISOString(); // due at the end of that day
    await api('/work-orders', { method: 'POST', body: JSON.stringify(body) });
    clearDraft(form, 'mt_draft_wo');
    await refresh();
    say('Work order added.');
  });
});

$('#assets').addEventListener('click', (e) => {
  const button = e.target.closest('[data-del-asset]');
  if (!button) return;
  if (!confirm('Delete this asset and all of its work orders?')) return;
  guarded(button, async () => {
    await api(`/assets/${button.dataset.delAsset}`, { method: 'DELETE' });
    await refresh();
    say('Asset deleted.');
  });
});

$('#assets').addEventListener('change', (e) => {
  const select = e.target.closest('[data-asset-status]');
  if (!select) return;
  guarded(select, async () => {
    await api(`/assets/${select.dataset.assetStatus}`, { method: 'PATCH', body: JSON.stringify({ status: select.value }) });
    await refresh();
    say('Status updated.');
  });
});

$('#orders').addEventListener('click', (e) => {
  const button = e.target.closest('[data-wo]');
  if (!button) return;
  const id = button.dataset.wo;
  const action = button.dataset.action;
  if (action === 'delete' && !confirm('Delete this work order?')) return;
  guarded(button, async () => {
    if (action === 'delete') await api(`/work-orders/${id}`, { method: 'DELETE' });
    else await api(`/work-orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status: action }) });
    await refresh();
    say(action === 'delete' ? 'Work order deleted.' : 'Work order updated.');
  });
});

$('#filter-status').addEventListener('change', renderOrders);
$('#filter-overdue').addEventListener('change', renderOrders);

$('#delete-data').addEventListener('click', (e) => {
  if (!confirm('Delete every asset and work order permanently? This cannot be undone.')) return;
  guarded(e.currentTarget, async () => {
    await api('/data', { method: 'DELETE' });
    await refresh();
    say('All data deleted.');
  });
});

// Keep the focused field visible when the phone keyboard opens.
document.addEventListener('focusin', (e) => {
  if (e.target.matches('input, select, textarea')) setTimeout(() => e.target.scrollIntoView({ block: 'center' }), 250);
});

$('#year').textContent = new Date().getFullYear();
keepDraft($('#asset-form'), 'mt_draft_asset');
keepDraft($('#wo-form'), 'mt_draft_wo');

fetch('/api/auth/me', { credentials: 'same-origin' })
  .then((res) => (res.ok ? showApp() : showLogin()))
  .catch(() => { showLogin(); say('Cannot reach the server. Check your connection and try again.', true); });
