<!-- View / update one service and see the events that offer it -->
<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import useVuelidate from '@vuelidate/core';
import { required } from '@vuelidate/validators';
import { getServiceById, getEventsByServiceId, updateService, deleteService } from '../api/api';
import { useLoggedInUserStore } from '../store/loggedInUser';
import { useApi } from '../composables/useApi';
import { formatDate } from '../utils/format';
import ServiceFields from '../components/ServiceFields.vue';
import DataTable from '../components/DataTable.vue';
import ApiStatus from '../components/ApiStatus.vue';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const user = useLoggedInUserStore();

const serviceId = route.params.id;
const service = reactive({ name: '', description: '', status: 'Active' });
const v$ = useVuelidate({ name: { required } }, service);
const events = ref([]);
const busy = ref(false);

const serviceLoad = useApi(() =>
  Promise.all([getServiceById(serviceId), getEventsByServiceId(serviceId)])
);

async function loadAll() {
  const result = await serviceLoad.execute();
  if (result) {
    const [record, serviceEvents] = result;
    Object.assign(service, {
      name: record.name || '',
      description: record.description || '',
      status: record.status || 'Active'
    });
    events.value = serviceEvents;
  }
}
onMounted(loadAll);

const eventColumns = [
  { label: 'Event Name', field: 'name' },
  { label: 'Event Date', field: 'date', render: (e) => formatDate(e.date) },
  { label: 'Event Address', field: 'address.line1' }
];

async function submitServiceUpdate() {
  if (!(await v$.value.$validate())) return;
  busy.value = true;
  try {
    await updateService(serviceId, service);
    toast.success('Service updated successfully');
    router.push('/findservice');
  } catch (err) {
    toast.error(err.message);
  } finally {
    busy.value = false;
  }
}

async function submitDeleteService() {
  if (events.value.length) {
    toast.info('Service can not be deleted since it is being used by events.');
    return;
  }
  if (!window.confirm(`Delete service "${service.name}"?`)) return;
  busy.value = true;
  try {
    await deleteService(serviceId);
    toast.success('Service deleted successfully');
    router.push('/findservice');
  } catch (err) {
    toast.error(err.message);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Service Details</h1>
    <div class="px-10 py-20">
      <ApiStatus
        :loading="serviceLoad.loading.value"
        :error="serviceLoad.error.value"
        loading-text="Loading service..."
        @retry="loadAll"
      >
        <p v-if="!user.isEditor" class="mb-6 italic text-gray-600">
          You have view-only access. Only editors can change services.
        </p>
        <ServiceFields v-model="service" :v="v$" :readonly="!user.isEditor" />
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div></div>
          <div class="flex justify-between mt-10 mr-20">
            <button
              type="button"
              class="bg-green-700 disabled:opacity-50 text-white rounded"
              :disabled="!user.isEditor || busy"
              @click="submitServiceUpdate"
            >
              Update Service
            </button>
          </div>
          <div class="flex justify-between mt-10 mr-20">
            <button
              type="button"
              class="bg-red-700 disabled:opacity-50 text-white rounded"
              :disabled="!user.isEditor || busy"
              @click="submitDeleteService"
            >
              Delete Service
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
          <div class="ml-10">
            <h2 class="text-2xl font-bold">List of Events</h2>
            <h3 class="italic">Click table row to view event details</h3>
          </div>
          <div class="flex flex-col col-span-2">
            <DataTable
              :columns="eventColumns"
              :rows="events"
              empty-message="No events offer this service yet."
              @row-click="(e) => router.push({ name: 'eventdetails', params: { id: e._id } })"
            />
          </div>
        </div>
      </ApiStatus>
    </div>
  </main>
</template>
