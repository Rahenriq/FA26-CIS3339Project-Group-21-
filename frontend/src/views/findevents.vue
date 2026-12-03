<!-- Lists events; users can search and click a row to open the event's details -->
<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getEvents, searchEvents } from '../api/api';
import { useApi } from '../composables/useApi';
import { formatDate } from '../utils/format';
import DataTable from '../components/DataTable.vue';
import ApiStatus from '../components/ApiStatus.vue';

const router = useRouter();

const searchBy = ref('Event Name');
const name = ref('');
const eventDate = ref('');

const activeQuery = ref(null);
const { data: events, loading, error, execute } = useApi(() =>
  activeQuery.value ? searchEvents(activeQuery.value) : getEvents()
);

const columns = [
  { label: 'Event Name', field: 'name' },
  { label: 'Event Date', field: 'date', render: (e) => formatDate(e.date) },
  { label: 'Event Address', field: 'address.line1' },
  { label: 'Attendees', field: 'attendees', render: (e) => e.attendees?.length ?? 0, sortBy: (e) => e.attendees?.length ?? 0 }
];

onMounted(execute);

function handleSubmitForm() {
  if (searchBy.value === 'Event Name') {
    if (!name.value) return;
    activeQuery.value = { searchBy: 'name', name: name.value };
  } else {
    if (!eventDate.value) return;
    // <input type="date"> already gives YYYY-MM-DD
    activeQuery.value = { searchBy: 'date', eventDate: eventDate.value };
  }
  execute();
}

function clearSearch() {
  name.value = '';
  eventDate.value = '';
  activeQuery.value = null;
  execute();
}

const openEvent = (event) => router.push({ name: 'eventdetails', params: { id: event._id } });
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">List of Events</h1>
    <div class="px-10 pt-20">
      <form
        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10"
        @submit.prevent="handleSubmitForm"
      >
        <h2 class="text-2xl font-bold">Search Event By</h2>
        <select v-model="searchBy" aria-label="Search event by" class="form-input">
          <option value="Event Name">Event Name</option>
          <option value="Event Date">Event Date</option>
        </select>
        <input
          v-if="searchBy === 'Event Name'"
          v-model="name"
          type="text"
          class="form-input"
          placeholder="Enter event name"
          aria-label="Event name"
        />
        <input v-else v-model="eventDate" type="date" class="form-input" aria-label="Event date" />
        <div class="md:col-start-3 md:col-span-2 mt-5 flex gap-4">
          <button class="border border-red-700 bg-white text-red-700 rounded" type="button" @click="clearSearch">
            Clear Search
          </button>
          <button class="bg-red-700 text-white rounded" type="submit">Search Event</button>
        </div>
      </form>
    </div>

    <hr class="mt-10 mb-10" />
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10 mb-10">
      <div class="ml-10">
        <h2 class="text-2xl font-bold">List of Events</h2>
        <h3 class="italic">Click table row to view event details</h3>
      </div>
      <div class="flex flex-col col-span-2">
        <ApiStatus :loading="loading" :error="error" loading-text="Loading events..." @retry="execute">
          <DataTable
            :columns="columns"
            :rows="events || []"
            :empty-message="activeQuery ? 'No events match your search.' : 'No events have been created yet.'"
            @row-click="openEvent"
          />
        </ApiStatus>
      </div>
    </div>
  </main>
</template>
