<!-- Client intake form (editors only) -->
<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import { createClient } from '../api/api';
import { useClientForm } from '../composables/useClientForm';
import ClientFields from '../components/ClientFields.vue';

const router = useRouter();
const toast = useToast();
const { client, v$ } = useClientForm();
const saving = ref(false);

async function submitForm() {
  if (!(await v$.value.$validate())) {
    toast.error('Please fix the highlighted fields');
    return;
  }
  saving.value = true;
  try {
    await createClient(client);
    toast.success('New client created successfully');
    router.push('/findclient');
  } catch (err) {
    toast.error(err.message);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Client Intake Form</h1>
    <div class="px-10 py-20">
      <form novalidate @submit.prevent="submitForm">
        <ClientFields v-model="client" :v="v$" />
        <div class="mt-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div></div>
          <div class="flex justify-between mr-20">
            <button class="bg-red-700 text-white rounded disabled:opacity-50" type="submit" :disabled="saving">
              Add Client
            </button>
          </div>
        </div>
      </form>
    </div>
  </main>
</template>
