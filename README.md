# Data Platform (CIS 3339, Group 21)

A MEVN app for nonprofit Community Health Workers: clients, events, services, event registration and a dashboard. One database serves many organizations. Each backend instance serves the single organization set in `ORG_ID`, and no data crosses organizations.

Based on work by Jeremy Griffith and Edwin Charly (Spring 2023), and by Elliot Farmer Garcia, Agatha Molski and Chris Blanco (Fall 2022).

```
backend/    Express + Mongoose REST API          (npm start, npm run db:init, npm test)
frontend/   Vue 3 + Vite + Pinia + Tailwind SPA  (npm run dev, npm run build, npm run serve, npm test)
```

## Prerequisites

* **Node.js 22.12+ (22.x), 24.x, or 26+**, Node.js 22 LTS recommended (`node -v`). npm comes with it.
* **MongoDB**: a local MongoDB 6+ server, or the team's dedicated MongoDB Atlas database. The connection string goes in `backend/.env`.
* Windows, macOS and Linux all work. Every command below is the same in PowerShell and in bash.

## Quick start (fresh clone → working app)

```powershell
# 1. backend
cd backend
npm install
npm run db:init        # creates the org, the demo users and sample data (safe to re-run)
npm start              # API on http://localhost:3000   (check: http://localhost:3000/health)

# 2. frontend  (second terminal)
cd frontend
npm install
npm run build          # production build -> frontend/dist
npm run serve          # serves the production build on http://localhost:5173
```

Open http://localhost:5173 and log in with one of the demo accounts.

For development with hot reload, run `npm run dev` in `frontend` instead of build/serve. It also uses port 5173. Use `npm run dev` in `backend` to restart the API on file changes.

## Demo accounts

| Role   | Username | Password | Can do |
| ------ | -------- | -------- | ------ |
| Viewer | `user`   | `user`   | Read clients, events, services, dashboard |
| Editor | `admin`  | `admin`  | Everything, including create, update, delete, register and deregister |

`npm run db:init` creates both accounts with **bcrypt-hashed** passwords from the `SEED_*` variables. It also creates an **Isolation Test Org** with one client, one event and one service. Those records must never be visible when you're logged into `ORG_ID`. The script prints their IDs. That org also has `other_admin` / `other_admin`, which works only on a backend started with that org's `ORG_ID`.

## Configuration (`.env` files are committed for grading)

These files hold course-project-only values. Normally `.env` files are never committed. This repo commits them so grading is reproducible. Rotate or disable the credentials after grading.

### `backend/.env`

| Variable | Purpose |
| --- | --- |
| `MONGO_URL` | MongoDB connection string. Points at the team's dedicated database. |
| `PORT` | API port (3000). |
| `ORG_ID` | ObjectId of the organization this instance serves. `db:init` creates it. |
| `ORG_NAME` | Name given to that org when `db:init` creates it. |
| `JWT_SECRET` | Secret for signing login tokens (course-project only). |
| `JWT_EXPIRES_IN` | Token lifetime (default `8h`). |
| `CORS_ORIGIN` | The **only** browser origin allowed to call the API. `http://localhost:5173` covers both `npm run dev` and `npm run serve`. For a deployed frontend, add its URL after a comma. |
| `SEED_VIEWER_USERNAME` / `SEED_VIEWER_PASSWORD` | Viewer account created by `db:init` (`user`/`user`). |
| `SEED_EDITOR_USERNAME` / `SEED_EDITOR_PASSWORD` | Editor account created by `db:init` (`admin`/`admin`). |

### `frontend/.env`

| Variable | Purpose |
| --- | --- |
| `VITE_ROOT_API` | Base URL of the backend (`http://localhost:3000`). Vite reads it **at build time**, so rebuild after changing it. `npm run build` fails on purpose if it is missing. |

## Database initialization (`npm run db:init`)

Run from `backend/`:

| Command | What it does |
| --- | --- |
| `npm run db:init` | Checks `.env` (exits with code 1 and lists the problems if something is missing or invalid). Connects, creates indexes, upserts the organization, creates or repairs the two demo accounts, and inserts 18 clients, 15 services and 16 events (10 in the last two months) with registrations. Every seeded record has a deterministic `_id`, so **re-running never creates duplicates and never deletes anything**. It also migrates data from the original template (`orgs`/`org` fields → `orgId`) and hashes any plaintext passwords it finds. Prints a summary at the end. |
| `npm run db:reset` | **Destructive.** Deletes clients, events, services and users that belong to `ORG_ID` and the isolation test org, then seeds again. Nothing else in the database is touched. Use it to get back to a clean demo state. |

You never need to open MongoDB by hand.

## Security model (S1)

* `requireAuth` returns 401 when the JWT is missing, invalid or expired. `requireRole('editor')` returns 403 for viewers. Both live in `backend/auth/middleware.js`.

| Operation | Middleware |
| --- | --- |
| Read clients, events, services, dashboard data | `requireAuth` |
| Create, update, delete, register, deregister | `requireAuth` + `requireRole('editor')` |
| `POST /users/login`, `GET /org`, `GET /health` | public |

* **Organization isolation.** The login token carries `orgId`. Every client, event and service query goes through `withOrg(filter, req)` in `backend/utils/withOrg.js`, which forces `{ orgId: req.user.orgId }` onto the filter. `orgId` in a request body is ignored. A record in another organization behaves as if it doesn't exist and returns **404**.
* CORS allows only `CORS_ORIGIN`. A failed login always returns `401 { "error": "Invalid username or password" }`, so the response doesn't reveal whether the username exists.

### Checking it by hand (curl; PowerShell users can run `curl.exe`)

```bash
# log in as the viewer and keep the token
curl -s -X POST http://localhost:3000/users/login -H "Content-Type: application/json" -d '{"username":"user","password":"user"}'
# viewer tries to create a client -> 403
curl -i -X POST http://localhost:3000/clients -H "Authorization: Bearer <viewer token>" -H "Content-Type: application/json" -d '{"firstName":"X"}'
# editor reads the isolation-test client printed by db:init -> 404
curl -i http://localhost:3000/clients/id/<isolation client id> -H "Authorization: Bearer <admin token>"
```

## API behavior

* **Errors (B2):** every error is `{ "error": "message" }`. Validation errors return 400, not-found 404, conflicts (for example, deleting a client who has registrations) 409, and unexpected errors 500 with a generic message. Stack traces and Mongo error details are only written to the server log.
* **Health:** `GET /health` returns `{ "status": "ok", "db": "connected" }` (200), or `{ "status": "degraded", "db": "disconnected" }` (503). No login needed.
* **Registration (B1):** `PUT /events/register?event=<id>&client=<id>` and `PUT /events/deregister?...` (editor only).
  * First registration returns `201 { message: "Client registered", eventId, clientId }`. A repeat returns `200 { "message": "Already registered" }`, and no duplicate is stored (`$addToSet` plus an atomic condition).
  * Deregistering someone who isn't registered returns `200 { "message": "Not registered" }`.
  * If the client or event is missing, or belongs to another org, the response is `404`.

## Frontend notes

* Every component uses `<script setup>` (Composition API).
* `src/composables/useApi.js` returns `{ data, loading, error, execute }`. The client, event and service lists and the dashboard use it. Each list has its own loading text, empty message and error box with a **Retry** button.
* `src/api/api.js` has **one** Axios response interceptor. It turns every failure into a readable message ("Unable to reach the server" when the backend is down). On a 401 it clears the token and the Pinia session and redirects to `/login`.
* `src/components/DataTable.vue` is one table for all lists. Clicking a header cycles ascending, descending, unsorted. It shows 10 rows per page with "Showing X–Y of Z", shows a "No results" row, and returns to page 1 whenever new rows arrive (no stale rows after a search).
* Session restore: on startup the saved token is decoded. If it is valid and not expired, the Pinia state and Axios header are restored. If it is expired or corrupted, it is cleared. Routes with `meta: { requiresEditor: true }` (`/clientform`, `/eventform`, `/serviceform`) redirect viewers to the matching list.

## Build and deployment (D2)

```powershell
cd frontend
npm install
npm run build     # exits 0; output in frontend/dist
npm run serve     # vite preview of dist on http://localhost:5173 (SPA fallback included)
```

**How the build is configured**

* `VITE_ROOT_API` is read from `frontend/.env`, or from the host's environment variables, at build time. No API URL is hard-coded in `src/`.
* `base: '/'` makes asset URLs absolute, so nested routes like `/clientdetails/:id` load their JS and CSS correctly.
* The router uses HTML5 history mode, so **the host must serve `index.html` for any unknown path** (the SPA fallback). Without it, refreshing `/clientdetails/123` returns 404.
* Paths use `fileURLToPath(new URL(...))`, and view file names are all lowercase and match their imports exactly. The build behaves the same on Windows and on case-sensitive Linux build servers.

**Deploying the frontend (static host, for example Netlify or Render Static Site)**

1. Build command: `npm install && npm run build`. Base/root directory: `frontend`. Publish directory: `dist`.
2. Environment variable: `VITE_ROOT_API=https://<your-backend-host>`.
3. SPA fallback:
   * **Netlify** uses `frontend/public/_redirects` (`/* /index.html 200`), which is copied into `dist` automatically.
   * **Render Static Site**: add the rewrite rule *Source* `/*` → *Destination* `/index.html`.
   * **nginx**: `location / { try_files $uri $uri/ /index.html; }`
   * **Apache**: `FallbackResource /index.html`

**Deploying the backend (for example Render Web Service)**

1. Root directory `backend`. Build command `npm install`. Start command `npm start`.
2. Set every variable from `backend/.env` in the host's environment settings. Set `CORS_ORIGIN` to the deployed frontend URL, or `http://localhost:5173,https://<frontend-host>` to allow both.
3. If you use Atlas, allow the host's IP in Atlas *Network Access*.
4. Run `npm run db:init` once (locally against the same `MONGO_URL` works), then open `https://<backend-host>/health`.

> TODO (team): if you deploy, write the URLs you actually used here.
> Frontend: `…`  Backend: `…`

## Tests (bonus)

| Command | Covers |
| --- | --- |
| `cd backend && npm test` | Jest + Supertest against an **in-memory MongoDB** (`mongodb-memory-server`), never the team database. Covers: viewer gets 403 and editor succeeds on the same route, org isolation for reads, updates, deletes and the dashboard, duplicate registration and not-registered rules, cross-org registration returning 404, the 400/404/500 error shape, identical login failure messages, CORS, and `/health`. The first run downloads a MongoDB binary (~100 MB). |
| `cd frontend && npm test` | Vitest: `useApi` success, failure, retry and stale-response handling, the interceptor (network message, 401 logout), session restore (valid, expired and corrupted token, logout), and DataTable sorting, pagination, empty row and reset after search. |

## Known limitations

* The JWT is kept in `localStorage`, so XSS on the site could steal it. An httpOnly cookie would be safer, but it needs same-site deployment and CSRF handling.
* Sorting and pagination are client-side. Very large lists would need server-side paging.
* `ORG_ID` selects the org per deployed instance. A single deployment can't switch organizations.
* Event dates are date-only and stored at 00:00 UTC.
* There is no UI for managing users. Accounts come from `db:init`.
