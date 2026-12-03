<!-- Create a new service (editors only) -->
<script setup>
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import useVuelidate from '@vuelidate/core';
import { required } from '@vuelidate/validators';
import { createService } from '../api/api';
import ServiceFields from '../components/ServiceFields.vue';

const router = useRouter();
const toast = useToast();

const service = reactive({ name: '', description: '', status: 'Active' });
const v$ = useVuelidate({ name: { required } }, service);
const saving = ref(false);

async function handleSubmitForm() {
  if (!(await v$.value.$validate())) return;
  saving.value = true;
  try {
    await createService(service);
    toast.success('New service created successfully');
    router.push('/findservice');
  } catch (err) {
    toast.error(err.message);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Create Service</h1>
    <div class="px-10 py-20">
      <form novalidate @submit.prevent="handleSubmitForm">
        <ServiceFields v-model="service" :v="v$" />
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div></div>
          <div class="flex justify-between mt-10 mr-20">
            <button class="bg-red-700 text-white rounded disabled:opacity-50" type="submit" :disabled="saving">
              Add Service
            </button>
          </div>
        </div>
      </form>
    </div>
  </main>
</template>
