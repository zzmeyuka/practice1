# Codecraft Task Management System for Keden

**Developed during internship at TOO Codecraft for Keden**

Internal corporate task management platform for **Keden** employees. Delivered by **TOO Codecraft** as part of internship work: React + Express + PostgreSQL stack with JWT security, role-aware APIs, dashboard analytics, and a simulated **Keden HR** integration endpoint for demo reports.

## Tech stack

| Layer       | Choices                               |
|------------|----------------------------------------|
| Frontend   | React 18, Vite, Tailwind CSS           |
| Backend    | Node.js, Express, Zod validation       |
| Database   | PostgreSQL via Prisma ORM              |
| Auth       | JWT (Bearer tokens)                    |
| API style  | RESTful JSON (`/api/...`)              |

### Project layout

```
/client   — SPA (Vite + Tailwind)
/server   — Express API + Prisma
```

Example env files ship as **`.env.example`** in `/client` and `/server`. Copy each to `.env` and configure `DATABASE_URL` before migrating.

## Features

- Registration & login with JWT persisted in the browser
- Roles: **employee**, **manager**, **admin**
- Tasks: CRUD with title, description, status (`todo`, `in_progress`, `done`), priority, deadline, `createdAt`; assign to users
- Filters: status, priority, assignee (`GET /api/tasks?…`)
- Dashboard: totals, completed count, overdue count, lanes grouped by status
- Protected routes server-side + UI hints for forbidden actions (e.g. delete)
- Managers/admins only may **delete** tasks
- Loading states, toast notifications (client), Morgan + structured-ish logs (server)
- Mock HR integration: `GET /api/keden/employees` (commented as Keden HR simulation)
- Example test-style routes under `/api/test/*` for smoke/manual checks

## Local setup

### Prerequisites

- **Node.js 18+ required** for the Vite 5 toolchain (Node 20+ recommended)
- PostgreSQL 14+

### 1. Database & server

```bash
cd server
cp .env.example .env
# Edit .env → set DATABASE_URL and JWT_SECRET
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Default API: `http://localhost:5000`  
Demo users (seed): **`demo12345`** — e.g. `aigerim.s@keden.local`, `daniyar.k@keden.local`, `nursultan.b@keden.local`, `madina.t@keden.local`

### 2. Client

```bash
cd client
cp .env.example .env   # optional; leave VITE_API_BASE empty for Vite proxy
npm install
npm run dev
```

Open `http://localhost:5173`. The dev server proxies `/api` → `http://localhost:5000`.

### Monorepo shortcut (repo root)

```bash
npm install
npm run install:all
# After server .env + migrate + seed once:
npm run dev
```

## API overview

| Method & path               | Notes                                  |
|-----------------------------|----------------------------------------|
| `POST /api/auth/register`   | New account (defaults to employee)      |
| `POST /api/auth/login`      | Returns `{ token, user }`              |
| `GET /api/auth/me`          | JWT required                           |
| `GET /api/tasks`            | Query: `status`, `priority`, `assignedUserId` |
| `POST /api/tasks`           | JWT required                           |
| `PATCH /api/tasks/:id`      | JWT required                           |
| `DELETE /api/tasks/:id`     | JWT + manager/admin                    |
| `GET /api/dashboard/stats`  | JWT required                           |
| `GET /keden/employees`      | Same mock HR payload (JWT; spec alias path) |
| `GET /api/keden/employees`  | JWT; mock HR directory                 |
| `GET /api/test/ping`      | Lightweight smoke probe                |

`GET /health` — process liveness.

## Security notes (production checklist)

- Rotate `JWT_SECRET`, enable HTTPS termination, tighten CORS to known origins
- Remove or protect `/api/test/*` routes in production deployments
- Add rate limiting, audit trails, and password policies as needed

## License

Educational / internal demo — use as-is for coursework or portfolio with attribution to TOO Codecraft and Keden as described above.
