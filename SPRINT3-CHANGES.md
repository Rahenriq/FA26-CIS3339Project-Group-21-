# Requirement → implementation map

Use this when writing the technical report or splitting the work into commits and PRs.

| Task | Where it lives | How to show it in the demo video |
| --- | --- | --- |
| **F1** Composition API | every `.vue` file uses `<script setup>`; shared form logic in `composables/useClientForm.js` and `useEventForm.js`; shared fields in `components/ClientFields.vue`, `EventFields.vue`, `ServiceFields.vue`, `ServiceChecklist.vue` | `grep -rn "data()" frontend/src` finds nothing; clicking through the app gives a clean console |
| **F2** `useApi` + interceptor | `composables/useApi.js`, `api/api.js` (single response interceptor), `components/ApiStatus.vue` | stop the backend, reload Find Service: "Unable to reach the server" with a Retry button |
| **F3** DataTable | `components/DataTable.vue`, used by findclient, findevents, findservice, eventdetails, servicedetails | sort a header 3 times; page through 18 clients; search while on page 2 |
| **F4** session restore and editor guard | `store/loggedInUser.js` (`restoreSession`), `main.js`, `router/index.js` (`requiresEditor`) | refresh on `/clientdetails/:id`; as `user`, type `/clientform` in the address bar |
| **S1** auth, roles, org isolation | `backend/auth/middleware.js`, `backend/utils/withOrg.js`, every route file, `app.js` (CORS), `routes/users.js` | curl as viewer → 403; GET the isolation-org client printed by db:init → 404 |
| **B1** registration rules | `backend/routes/events.js` (`/register`, `/deregister`) | add the same client twice; remove a client who isn't registered |
| **B2** error shape and health | `backend/utils/errorHandler.js`, `utils/http.js`, `app.js` (`/health`) | `GET /health`; POST a client with no last name → `400 { error }` |
| **D1** db:init | `backend/scripts/db-init.js`, `backend/.env` | run `npm run db:init` twice: the second run creates 0 records |
| **D2** build and deploy | `frontend/vite.config.js`, `frontend/.env`, `frontend/public/_redirects`, README "Build and deployment" | `npm run build` then `npm run serve`; refresh a nested route |
| **Bonus** tests | `backend/tests/*.test.js`, `frontend/tests/*.test.js` | `npm test` in both folders |

## Other fixes made along the way

* `eventDetails.vue` is renamed to `eventdetails.vue`. The router imported the lowercase name, so the build failed on Linux and other case-sensitive hosts. **On Windows or macOS, commit this rename with two `git mv` steps**: `git mv eventDetails.vue tmp.vue` then `git mv tmp.vue eventdetails.vue`.
* The Create Event description box had no `v-model`, so descriptions were never saved.
* Every toast that showed `[object Object]` or dropped the error message now shows the real message.
* The `catch { throw (error) }` ReferenceError in App.vue and the dead Vuex `logout` are removed.
* Search input is escaped before it goes into a regex (prevents ReDoS and regex injection).
* `orgId`, `_id` and `attendees` in a request body are ignored, so a body can't move a record to another org or bypass the registration rules.
* Users can't mutate data from another org through `findByIdAndUpdate` (the old update routes didn't check org at all).
* `create_hash.js` is replaced by `db:init`. `npm start` now runs `node server.js` (nodemon was never installed). Vite is upgraded to 8.4.1, and the unused Vue 2 `vuelidate` package is removed.
* Chart.js charts are destroyed when you leave the dashboard ("Canvas is already in use" errors), and the old `gridLines` option is now `grid`.
* `package-lock.json` is no longer git-ignored, so everyone installs the same versions.

## Final Security and Integration Review

- Backend bcrypt upgraded to 6.0.0.
- Backend uuid upgraded to 11.1.1.
- Frontend Vite upgraded to 8.4.1.
- Frontend Vitest upgraded to 5.1.2.
- Backend automated tests: 33/33 passed.
- Frontend automated tests: 17/17 passed.
- Frontend production build: passed.
- Post-upgrade manual smoke tests: 7/7 passed.
- Production dependency audits: zero reported vulnerabilities in both frontend and backend.
- Remaining development dependency audit findings: 10 moderate in backend and 4 moderate in frontend.
- Remaining findings involve development tooling and are documented for future maintenance.
- Backend environment credentials are excluded from Git.
- Both package lockfiles are included for reproducible installations.
- Integration is isolated on the sprint3-integration branch for team review before merging into main.

Demo database initialization is restricted to local, non-production MongoDB databases. Do not use demo accounts in production.
