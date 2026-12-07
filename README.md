# Maintenance Tracker

A web app and REST API for tracking plant equipment and the maintenance work orders raised against it. Built as a portfolio project with Node.js, Express 5 and MongoDB.

**Status:** MVP complete. Planned: user roles, pagination and email reminders.

## Features

- Register equipment (assets) with a unique tag, location and status.
- Raise work orders against an asset with a priority and a due date.
- Move work orders through open, in progress and done.
- See overdue work orders at a glance, with a filter for overdue only.
- Single administrator sign-in using an HttpOnly session cookie.
- Delete my data button that permanently removes every record.
- Form drafts survive a refresh or the back button.
- Light and dark mode, large tap targets and a layout that works on phones.

## Tech stack

| Area | Choice |
| --- | --- |
| Runtime | Node.js 20 or newer |
| Server | Express 5 |
| Database | MongoDB with Mongoose |
| Validation | zod |
| Auth | JSON Web Token in an HttpOnly, SameSite=Strict cookie |
| Security | Helmet, express-rate-limit, 10 KB body limit |
| Front end | Plain HTML, CSS and JavaScript |
| Tests | Vitest, Supertest, mongodb-memory-server |

## Getting started

You need Node.js 20 or newer and a MongoDB database (a free MongoDB Atlas cluster works).

```bash
git clone https://github.com/Temiloluwa-Fafiyebi/maintenance-tracker.git
cd maintenance-tracker
npm install
cp .env.example .env
```

Open `.env` and fill in the values below, then start the server:

```bash
npm run dev
```

Open http://localhost:3000 and sign in with your admin password.

### Environment variables

| Name | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string. Include the database name, for example `/maintenance-tracker`. |
| `JWT_SECRET` | Long random string used to sign session tokens. |
| `ADMIN_PASSWORD` | Password for the single administrator account. |
| `PORT` | Port to listen on. Defaults to 3000. |
| `NODE_ENV` | Set to `production` on your host so the session cookie is marked Secure. |

Never commit `.env`. It is listed in `.gitignore`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the server and restart on file changes. |
| `npm start` | Start the server. |
| `npm test` | Run the API tests against an in-memory MongoDB. |

## API

All routes except `/api/auth/*` need the admin session cookie.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login` | Sign in with the admin password |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Check the session |
| GET, POST | `/api/assets` | List or create assets |
| PATCH, DELETE | `/api/assets/:id` | Update an asset, or delete it together with its work orders |
| GET | `/api/work-orders` | List work orders. Filters: `status`, `asset`, `overdue=true` |
| POST | `/api/work-orders` | Create a work order |
| PATCH, DELETE | `/api/work-orders/:id` | Update a work order, or delete it |
| DELETE | `/api/data` | Delete every record |

Errors return JSON in the form `{ "error": "message" }`. Validation errors also include a `fields` object.

## Data model

- **Asset:** name, tag (unique, uppercase), location, status (operational, under maintenance, out of service).
- **WorkOrder:** asset (reference), title, description, priority, status, due date, completed time.

A work order is overdue when its status is not done and its due date has passed. A compound index on status and due date supports that query.

## Security notes

- The database connection string and admin password live only in server environment variables. The browser never receives them.
- The admin password is compared in constant time.
- Login is limited to 10 attempts per 15 minutes per IP address, and the API as a whole is rate limited.
- Helmet sets security headers, and page text is escaped before it is inserted into the HTML.
- A central error handler returns friendly messages and logs the real error on the server only.

## Testing

`npm test` covers sign-in, validation, duplicate asset tags, malformed ids, the overdue list, cascade deletes and the delete-all-data route. The first run downloads a MongoDB binary, so it needs an internet connection.

## Known issues

`npm audit` reports an advisory in zod (memory use when validating very large arrays). It does not apply here because no schema in this project accepts an array and request bodies are capped at 10 KB.

## Project structure

```
maintenance-tracker/
  app.js               Express app setup
  server.js            Database connection and startup
  src/
    models/            Asset and WorkOrder schemas
    routes/            auth, assets, work orders, data
    middleware/        session check, validation, error handler
  public/              Pages, styles and client script
  tests/               API tests
```

## Scope

This version has one administrator. It does not include multiple users, pagination, file attachments or email reminders.

## Author

Built by Temiloluwa Daniella Fafiyebi, Software Engineering student at Babcock University. GitHub: https://github.com/Temiloluwa-Fafiyebi
