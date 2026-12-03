<!-- Login view -->
<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import { useLoggedInUserStore } from '../store/loggedInUser';

const store = useLoggedInUserStore();
const route = useRoute();
const router = useRouter();
const toast = useToast();

const username = ref('');
const password = ref('');
const submitting = ref(false);
const errorMessage = ref(
  route.query.expired ? 'Your session has expired. Please log in again.' : ''
);

async function submit() {
  errorMessage.value = '';
  if (!username.value.trim() || !password.value) {
    errorMessage.value = 'Username and password are required.';
    return;
  }
  submitting.value = true;
  try {
    await store.login(username.value.trim(), password.value);
    toast.success('Login successful!');
    // go back to the page the user originally asked for (only internal paths)
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/';
    router.push(redirect);
  } catch (err) {
    errorMessage.value = err.message; // already readable, from the API interceptor
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Welcome</h1>
    <form novalidate @submit.prevent="submit">
      <div class="flex justify-center mt-10">
        <label>
          <span class="text-gray-700">Username</span>
          <span style="color: #ff0000">*</span>
          <input v-model="username" type="text" autocomplete="username" class="form-input" />
        </label>
      </div>
      <div class="flex justify-center mt-10">
        <label>
          <span class="text-gray-700">Password</span>
          <span style="color: #ff0000">*</span>
          <input v-model="password" type="password" autocomplete="current-password" class="form-input" />
        </label>
      </div>
      <p v-if="errorMessage" role="alert" class="text-center text-red-600 mt-6">{{ errorMessage }}</p>
      <div class="flex justify-center mt-10">
        <button class="bg-red-700 text-white rounded disabled:opacity-50" type="submit" :disabled="submitting">
          {{ submitting ? 'Logging in...' : 'Login' }}
        </button>
      </div>
    </form>
  </div>
</template>
