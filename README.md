# Maintenance Tracker

Track plant equipment (assets) and the maintenance work orders raised against them.
Node 20+, Express 5, MongoDB (Mongoose), zod, JWT session cookie, plain HTML, CSS and JavaScript front end.

## Run it

```bash
npm install
cp .env.example .env     # then edit the three values
npm run dev              # http://localhost:3000
npm test                 # API tests against an in-memory MongoDB
```

## API

All routes except `/api/auth/*` need the admin session cookie.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /api/auth/login | Sign in with the admin password |
| POST | /api/auth/logout | Sign out |
| GET | /api/auth/me | Check the session |
| GET, POST | /api/assets | List or create assets |
| PATCH, DELETE | /api/assets/:id | Update an asset, or delete it with its work orders |
| GET | /api/work-orders | List; filters `status`, `asset`, `overdue=true` |
| POST | /api/work-orders | Create a work order |
| PATCH, DELETE | /api/work-orders/:id | Update status and fields, or delete |
| DELETE | /api/data | Delete every record |

## Scope

MVP: one administrator, assets, work orders, overdue view. Not included yet: multiple users and roles, pagination, file attachments, email reminders.
