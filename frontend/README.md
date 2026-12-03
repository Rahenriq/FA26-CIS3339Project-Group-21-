# Frontend (Vue 3 + Vite + Pinia + Tailwind)

See the root `README.md` for full setup and deployment.

```powershell
npm install
npm run dev       # dev server, http://localhost:5173
npm run build     # production build -> dist/ (requires VITE_ROOT_API in .env)
npm run serve     # serve dist/ on http://localhost:5173 with SPA fallback
npm test          # Vitest unit/component tests
```

`VITE_ROOT_API` (in `.env`) is the backend URL and is read at build time.

Layout

```
src/api/api.js                Axios client + the single error/401 interceptor
src/composables/useApi.js     { data, loading, error, execute }
src/composables/use*Form.js   shared form state + Vuelidate rules
src/components/DataTable.vue  reusable sortable/paginated table
src/components/ApiStatus.vue  loading / error+retry display
src/components/*Fields.vue    form fields shared by create + details views
src/store/loggedInUser.js     Pinia session store (restoreSession, login, logout)
src/router/index.js           routes, requiresAuth / requiresEditor guard
public/_redirects             SPA fallback for Netlify
```
