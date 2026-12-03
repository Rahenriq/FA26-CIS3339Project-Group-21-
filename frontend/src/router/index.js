import { createRouter, createWebHistory } from 'vue-router';
import { useToast } from 'vue-toastification';
import { useLoggedInUserStore } from '../store/loggedInUser';

// File names are all lowercase and match these imports exactly, so the build
// behaves the same on case-sensitive (Linux hosts) and case-insensitive file systems.
//
// meta.requiresAuth   - must be logged in
// meta.requiresEditor - must be logged in AND have the editor role (F4)
const routes = [
  { path: '/', name: 'home', meta: { requiresAuth: true }, component: () => import('../views/home.vue') },
  { path: '/login', name: 'login', component: () => import('../views/login.vue') },

  { path: '/clientform', name: 'clientform', meta: { requiresAuth: true, requiresEditor: true }, component: () => import('../views/clientform.vue') },
  { path: '/findclient', name: 'findclient', meta: { requiresAuth: true }, component: () => import('../views/findclient.vue') },
  { path: '/clientdetails/:id', name: 'clientdetails', meta: { requiresAuth: true }, component: () => import('../views/clientdetails.vue') },

  { path: '/eventform', name: 'eventform', meta: { requiresAuth: true, requiresEditor: true }, component: () => import('../views/eventform.vue') },
  { path: '/findevents', name: 'findevents', meta: { requiresAuth: true }, component: () => import('../views/findevents.vue') },
  { path: '/eventdetails/:id', name: 'eventdetails', meta: { requiresAuth: true }, component: () => import('../views/eventdetails.vue') },

  { path: '/serviceform', name: 'serviceform', meta: { requiresAuth: true, requiresEditor: true }, component: () => import('../views/serviceform.vue') },
  { path: '/findservice', name: 'findservice', meta: { requiresAuth: true }, component: () => import('../views/findservice.vue') },
  { path: '/servicedetails/:id', name: 'servicedetails', meta: { requiresAuth: true }, component: () => import('../views/servicedetails.vue') },

  // unknown URLs go to the dashboard instead of a blank page
  { path: '/:pathMatch(.*)*', redirect: '/' }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
});

// One global guard for authentication and editor-only routes
router.beforeEach((to) => {
  const user = useLoggedInUserStore();

  if (to.matched.some((r) => r.meta.requiresAuth) && !user.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (to.matched.some((r) => r.meta.requiresEditor) && !user.isEditor) {
    // viewer typed an editor-only URL: send them to the matching list instead
    const fallback = { clientform: 'findclient', eventform: 'findevents', serviceform: 'findservice' };
    useToast().warning('Only editors can open that page.');
    return { name: fallback[to.name] || 'home' };
  }

  if (to.name === 'login' && user.isLoggedIn) {
    return { name: 'home' };
  }
});

export default router;
