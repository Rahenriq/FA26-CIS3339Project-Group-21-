<!-- Create a new event (editors only) -->
<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import { getServices, createEvent } from '../api/api';
import { useEventForm } from '../composables/useEventForm';
import EventFields from '../components/EventFields.vue';

const router = useRouter();
const toast = useToast();
const { event, v$, payload } = useEventForm({ isNew: true });
const services = ref([]);
const activeServices = computed(() => services.value.filter((s) => s.status === 'Active'));
const saving = ref(false);

onMounted(async () => {
  try {
    services.value = await getServices();
  } catch (err) {
    toast.error(`Could not load services: ${err.message}`);
  }
});

async function handleSubmitForm() {
  if (!(await v$.value.$validate())) {
    toast.error('Please fix input field errors');
    return;
  }
  saving.value = true;
  try {
    await createEvent(payload());
    toast.success('New event created successfully');
    router.push('/findevents');
  } catch (err) {
    toast.error(err.message);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Create New Event</h1>
    <div class="px-10 py-20">
      <form novalidate @submit.prevent="handleSubmitForm">
        <EventFields v-model="event" :v="v$" :services="activeServices" />
        <div class="mt-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div></div>
          <div class="flex justify-between mr-20">
            <button class="bg-red-700 text-white rounded disabled:opacity-50" type="submit" :disabled="saving">
              Add New Event
            </button>
          </div>
        </div>
      </form>
    </div>
  </main>
</template>
