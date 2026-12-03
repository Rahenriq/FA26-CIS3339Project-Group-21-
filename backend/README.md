# Backend (Express + Mongoose)

See the root `README.md` for the full setup, security model and deployment guide.

```powershell
npm install
npm run db:init     # create org, demo users (user/user, admin/admin) and sample data - safe to re-run
npm run db:reset    # DESTRUCTIVE: wipe demo-org data and re-seed
npm start           # node server.js  (http://localhost:3000, GET /health)
npm run dev         # same, restarting on file changes (nodemon)
npm test            # Jest + Supertest against an in-memory MongoDB
```

Layout

```
server.js              config check, Mongo connection, listen
app.js                 express app: CORS, JSON, routes, 404 + error handler, /health
config.js              loads .env and validates required variables
auth/middleware.js     requireAuth, requireRole(...)
utils/withOrg.js       withOrg(filter, req) - org scoping used by every query
utils/http.js          HttpError helpers, asyncHandler, id/regex/body sanitizing
utils/errorHandler.js  { error } JSON responses for every failure
routes/*.js            clients, events (incl. register/deregister), services, users, org
models/models.js       Mongoose schemas (clients/events/services carry orgId)
scripts/db-init.js     npm run db:init / db:reset
tests/                 middleware.test.js (no DB), api.test.js (in-memory DB)
```
