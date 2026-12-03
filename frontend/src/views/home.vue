<!-- Dashboard: recent event attendance and clients by zip code -->
<script setup>
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getAttendance, getClientsByZipCode } from '../api/api';
import { useApi } from '../composables/useApi';
import { formatDate } from '../utils/format';
import AttendanceChart from '../components/barChart.vue';
import ZipChart from '../components/donutZipChart.vue';
import ApiStatus from '../components/ApiStatus.vue';

const router = useRouter();

const attendance = useApi(() => getAttendance());
const zips = useApi(() => getClientsByZipCode());

const recentEvents = computed(() => attendance.data.value || []);
const labels = computed(() => recentEvents.value.map((e) => `${e.name} (${formatDate(e.date)})`));
const counts = computed(() => recentEvents.value.map((e) => e.attendees.length));

const zipRows = computed(() => zips.data.value || []);
const zipLabels = computed(() => zipRows.value.map((z) => z._id));
const zipCounts = computed(() => zipRows.value.map((z) => z.count));

onMounted(() => {
  attendance.execute();
  zips.execute();
});

const openEvent = (id) => router.push({ name: 'eventdetails', params: { id } });
</script>

<template>
  <main class="mb-10">
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Dashboard</h1>

    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <div class="ml-10"></div>
      <section class="flex flex-col col-span-2">
        <h2 class="font-bold text-3xl text-red-700 tracking-widest text-center mt-10 mb-5">
          Events Attendance
        </h2>
        <p class="text-center italic text-gray-600 mb-3">Events from the past two months</p>
        <ApiStatus
          :loading="attendance.loading.value"
          :error="attendance.error.value"
          loading-text="Loading attendance..."
          @retry="attendance.execute"
        >
          <p v-if="!recentEvents.length" class="text-center mt-5 italic">
            No events in the past two months.
          </p>
          <template v-else>
            <table class="min-w-full shadow-md rounded">
              <thead class="bg-gray-50 text-xl">
                <tr>
                  <th class="p-4 text-left">Event Name</th>
                  <th class="p-4 text-left">Event Date</th>
                  <th class="p-4 text-left">Number of Attendees</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-300">
                <tr
                  v-for="event in recentEvents"
                  :key="event._id"
                  class="cursor-pointer hover:bg-red-50"
                  @click="openEvent(event._id)"
                >
                  <td class="p-2 text-left">{{ event.name }}</td>
                  <td class="p-2 text-left">{{ formatDate(event.date) }}</td>
                  <td class="p-2 text-left">{{ event.attendees.length }}</td>
                </tr>
              </tbody>
            </table>
            <AttendanceChart :label="labels" :chart-data="counts" />
          </template>
        </ApiStatus>
      </section>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <div class="ml-10"></div>
      <section class="flex flex-col col-span-2">
        <h2 class="font-bold text-3xl text-red-700 tracking-widest text-center mt-10 mb-5">
          Clients by Zip Code
        </h2>
        <ApiStatus
          :loading="zips.loading.value"
          :error="zips.error.value"
          loading-text="Loading client zip codes..."
          @retry="zips.execute"
        >
          <p v-if="!zipRows.length" class="text-center mt-5 italic">No clients with a zip code yet.</p>
          <template v-else>
            <table class="min-w-full shadow-md rounded">
              <thead class="bg-gray-50 text-xl">
                <tr>
                  <th class="p-4 text-left">Zip Code</th>
                  <th class="p-4 text-left">Client Count</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-300">
                <tr v-for="zip in zipRows" :key="zip._id">
                  <td class="p-2 text-left">{{ zip._id }}</td>
                  <td class="p-2 text-left">{{ zip.count }}</td>
                </tr>
              </tbody>
            </table>
            <div class="flex justify-center mt-10">
              <ZipChart :label="zipLabels" :chart-data="zipCounts" />
            </div>
          </template>
        </ApiStatus>
      </section>
    </div>
  </main>
</template>
