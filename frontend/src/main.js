import { createApp, markRaw } from 'vue';
import { createPinia } from 'pinia';
import Toast from 'vue-toastification';
import 'vue-toastification/dist/index.css';

import App from './App.vue';
import router from './router';
import './index.css';
import { setUnauthorizedHandler } from './api/api';
import { useLoggedInUserStore } from './store/loggedInUser';

const app = createApp(App);

const pinia = createPinia();
// lets store actions navigate (this.$router)
pinia.use(({ store }) => {
  store.$router = markRaw(router);
});
app.use(pinia);

// F4: restore a saved, unexpired session BEFORE the router's first navigation,
// so a page refresh doesn't bounce a logged-in user to /login.
const user = useLoggedInUserStore();
user.restoreSession();

// F2: any 401 from the API clears the session and sends the user to /login
setUnauthorizedHandler(() => {
  user.clearSession();
  const current = router.currentRoute.value;
  if (current.name !== 'login') {
    router.push({ name: 'login', query: { redirect: current.fullPath, expired: '1' } });
  }
});

app.use(router);
app.use(Toast, { position: 'bottom-right' });
app.mount('#app');
