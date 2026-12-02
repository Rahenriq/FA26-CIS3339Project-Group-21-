<!-- Main layout: navigation bar + rendered route -->
<script setup>
import { ref, onMounted } from 'vue';
import { useToast } from 'vue-toastification';
import { useLoggedInUserStore } from './store/loggedInUser';
import { getOrgName } from './api/api';
import logoUrl from './assets/DanPersona.svg';

const toast = useToast();
const user = useLoggedInUserStore();
const orgName = ref('Dataplatform');

onMounted(async () => {
  try {
    orgName.value = await getOrgName();
  } catch (err) {
    // err.message is already readable (api.js interceptor)
    console.error('Could not load organization name:', err);
    toast.error(`Could not load organization name: ${err.message}`);
  }
});

function logout() {
  user.logout();
  toast.info('You have been logged out!');
}
</script>

<template>
  <main class="flex flex-row">
    <div id="_container" class="min-h-screen">
      <header class="w-full">
        <section class="text-center">
          <img class="m-auto" :src="logoUrl" alt="Data Platform logo" />
        </section>
        <nav class="mt-10">
          <ul class="flex flex-col gap-4">
            <li v-if="user.isLoggedIn">
              <router-link to="/">
                <span class="material-icons nav-icon">dashboard</span>
                Dashboard
              </router-link>
            </li>
            <li v-if="!user.isLoggedIn">
              <router-link to="/login">
                <span class="material-icons nav-icon">login</span>
                Login
              </router-link>
            </li>
            <li v-if="user.isLoggedIn">
              <a href="#" @click.prevent="logout">
                <span class="material-icons nav-icon">logout</span>
                Logout
              </a>
            </li>
            <!-- editor-only links -->
            <template v-if="user.isEditor">
              <li>
                <router-link to="/clientform">
                  <span class="material-icons nav-icon">people</span>
                  Client Intake Form
                </router-link>
              </li>
              <li>
                <router-link to="/eventform">
                  <span class="material-icons nav-icon">event</span>
                  Create Event
                </router-link>
              </li>
              <li>
                <router-link to="/serviceform">
                  <span class="material-icons nav-icon">volunteer_activism</span>
                  Create Service
                </router-link>
              </li>
            </template>
            <template v-if="user.isLoggedIn">
              <li>
                <router-link to="/findclient">
                  <span class="material-icons nav-icon">search</span>
                  Find Client
                </router-link>
              </li>
              <li>
                <router-link to="/findevents">
                  <span class="material-icons nav-icon">search</span>
                  Find Event
                </router-link>
              </li>
              <li>
                <router-link to="/findservice">
                  <span class="material-icons nav-icon">search</span>
                  Find Service
                </router-link>
              </li>
            </template>
          </ul>
        </nav>
        <p v-if="user.isLoggedIn" class="mt-10 text-sm opacity-80">
          Signed in as <strong>{{ user.name }}</strong> ({{ user.role }})
        </p>
      </header>
    </div>
    <div class="grow w-4/5">
      <section
        class="justify-end items-center h-24 flex"
        style="background: linear-gradient(250deg, #c8102e 70%, #efecec 50.6%)"
      >
        <h1 class="mr-20 text-3xl text-white">{{ orgName }}</h1>
      </section>
      <div>
        <router-view :key="$route.fullPath" />
      </div>
    </div>
  </main>
</template>

<style scoped>
#_container {
  background-color: #c8102e;
  color: white;
  padding: 18px;
}
.nav-icon {
  position: relative;
  top: 6px;
}
</style>
