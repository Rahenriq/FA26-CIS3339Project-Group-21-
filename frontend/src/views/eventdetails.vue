<!-- View / update one event and see its attendees -->
<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import { getEventById, getEventAttendees, getServices, updateEvent, deleteEvent } from '../api/api';
import { useLoggedInUserStore } from '../store/loggedInUser';
import { useEventForm } from '../composables/useEventForm';
import { useApi } from '../composables/useApi';
import { fullName } from '../utils/format';
import EventFields from '../components/EventFields.vue';
import DataTable from '../components/DataTable.vue';
import ApiStatus from '../components/ApiStatus.vue';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const user = useLoggedInUserStore();

const eventId = route.params.id;
const { event, v$, load, payload } = useEventForm();
const attendees = ref([]);
const services = ref([]);
const busy = ref(false);

const eventLoad = useApi(() =>
  Promise.all([getEventById(eventId), getEventAttendees(eventId), getServices()])
);

async function loadAll() {
  const result = await eventLoad.execute();
  if (result) {
    const [eventRecord, clients, allServices] = result;
    load(eventRecord);
    attendees.value = clients;
    services.value = allServices;
  }
}
onMounted(loadAll);

const attendeeColumns = [
  { label: 'Name', field: 'lastName', render: fullName },
  { label: 'City', field: 'address.city' },
  { label: 'Phone Number', field: 'phoneNumber.primary' }
];

async function submitEventUpdate() {
  if (!(await v$.value.$validate())) {
    toast.error('Please fix input field errors');
    return;
  }
  busy.value = true;
  try {
    await updateEvent(eventId, payload());
    toast.success('Event updated successfully');
    router.push('/findevents');
  } catch (err) {
    toast.error(err.message);
  } finally {
    busy.value = false;
  }
}

async function submitDeleteEvent() {
  if (attendees.value.length) {
    toast.info('Event can not be deleted since it has attendees.');
    return;
  }
  if (!window.confirm(`Delete event "${event.name}"?`)) return;
  busy.value = true;
  try {
    await deleteEvent(eventId);
    toast.success('Event deleted successfully');
    router.push('/findevents');
  } catch (err) {
    toast.error(err.message);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Event Details</h1>
    <div class="px-10 py-20">
      <ApiStatus
        :loading="eventLoad.loading.value"
        :error="eventLoad.error.value"
        loading-text="Loading event..."
        @retry="loadAll"
      >
        <p v-if="!user.isEditor" class="mb-6 italic text-gray-600">
          You have view-only access. Only editors can change events.
        </p>
        <EventFields v-model="event" :v="v$" :services="services" :readonly="!user.isEditor" />

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div></div>
          <div class="flex justify-between mt-10 mr-20">
            <button
              type="button"
              class="bg-green-700 disabled:opacity-50 text-white rounded"
              :disabled="!user.isEditor || busy"
              @click="submitEventUpdate"
            >
              Update Event
            </button>
          </div>
          <div class="flex justify-between mt-10 mr-20">
            <button
              type="button"
              class="bg-red-700 disabled:opacity-50 text-white rounded"
              :disabled="!user.isEditor || busy"
              @click="submitDeleteEvent"
            >
              Delete Event
            </button>
          </div>
          <div class="flex justify-between mt-10 mr-20">
            <button type="button" class="border border-red-700 bg-white text-red-700 rounded" @click="router.back()">
              Go back
            </button>
          </div>
        </div>

        <hr class="mt-10 mb-10" />
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div>
            <h2 class="text-2xl font-bold">List of Attendees</h2>
            <h3 class="italic">Click table row to view client details</h3>
          </div>
          <div class="flex flex-col col-span-2">
            <DataTable
              :columns="attendeeColumns"
              :rows="attendees"
              empty-message="No one is registered for this event yet."
              @row-click="(c) => router.push({ name: 'clientdetails', params: { id: c._id } })"
            />
          </div>
        </div>
      </ApiStatus>
    </div>
  </main>
</template>
