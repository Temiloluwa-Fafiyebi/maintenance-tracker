import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import Asset from '../src/models/Asset.js';
import WorkOrder from '../src/models/WorkOrder.js';

let mongod;
let app;
let agent;

const yesterday = () => new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
const nextWeek = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret';
  process.env.ADMIN_PASSWORD = 'test-password';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Asset.init();
  app = createApp();
  agent = request.agent(app);
  await agent.post('/api/auth/login').send({ password: 'test-password' }).expect(200);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([Asset.deleteMany({}), WorkOrder.deleteMany({})]);
});

async function makeAsset(tag = 'GT-01') {
  const res = await agent.post('/api/assets').send({ name: 'Gas turbine 1', tag, location: 'Unit 1' }).expect(201);
  return res.body;
}

describe('auth', () => {
  it('blocks requests without a session', async () => {
    await request(app).get('/api/assets').expect(401);
  });

  it('rejects a wrong password', async () => {
    await request(app).post('/api/auth/login').send({ password: 'nope' }).expect(401);
  });
});

describe('assets', () => {
  it('creates an asset and uppercases the tag', async () => {
    const asset = await makeAsset('gt-02');
    expect(asset.tag).toBe('GT-02');
  });

  it('rejects a duplicate tag with 409', async () => {
    await makeAsset('GT-01');
    await agent.post('/api/assets').send({ name: 'Copy', tag: 'gt-01' }).expect(409);
  });

  it('rejects invalid input with 400 and field errors', async () => {
    const res = await agent.post('/api/assets').send({ name: '', tag: '' }).expect(400);
    expect(res.body.fields.name).toBeDefined();
  });

  it('returns 400 for a malformed id', async () => {
    await agent.delete('/api/assets/not-an-id').expect(400);
  });
});

describe('work orders', () => {
  it('lists overdue orders and drops them once done', async () => {
    const asset = await makeAsset();
    const late = await agent.post('/api/work-orders')
      .send({ asset: asset._id, title: 'Replace filter', dueDate: yesterday() }).expect(201);
    await agent.post('/api/work-orders')
      .send({ asset: asset._id, title: 'Inspect valve', dueDate: nextWeek() }).expect(201);

    let overdue = await agent.get('/api/work-orders?overdue=true').expect(200);
    expect(overdue.body).toHaveLength(1);
    expect(overdue.body[0].title).toBe('Replace filter');

    const done = await agent.patch(`/api/work-orders/${late.body._id}`).send({ status: 'done' }).expect(200);
    expect(done.body.completedAt).toBeTruthy();

    overdue = await agent.get('/api/work-orders?overdue=true').expect(200);
    expect(overdue.body).toHaveLength(0);
  });

  it('rejects a work order for an asset that does not exist', async () => {
    await agent.post('/api/work-orders')
      .send({ asset: new mongoose.Types.ObjectId().toString(), title: 'Ghost', dueDate: nextWeek() }).expect(404);
  });

  it('deletes an asset together with its work orders', async () => {
    const asset = await makeAsset();
    await agent.post('/api/work-orders').send({ asset: asset._id, title: 'Oil check', dueDate: nextWeek() }).expect(201);
    await agent.delete(`/api/assets/${asset._id}`).expect(204);
    expect(await WorkOrder.countDocuments()).toBe(0);
  });
});

describe('delete my data', () => {
  it('wipes every record', async () => {
    const asset = await makeAsset();
    await agent.post('/api/work-orders').send({ asset: asset._id, title: 'Oil check', dueDate: nextWeek() }).expect(201);
    await agent.delete('/api/data').expect(200);
    expect(await Asset.countDocuments()).toBe(0);
    expect(await WorkOrder.countDocuments()).toBe(0);
  });
});
