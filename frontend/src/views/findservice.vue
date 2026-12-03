<!-- Lists services; users can search and click a row to open the service's details -->
<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getServices, searchServices } from '../api/api';
import { useApi } from '../composables/useApi';
import DataTable from '../components/DataTable.vue';
import ApiStatus from '../components/ApiStatus.vue';

const router = useRouter();

const searchBy = ref('Service Name');
const name = ref('');
const description = ref('');

const activeQuery = ref(null);
const { data: services, loading, error, execute } = useApi(() =>
  activeQuery.value ? searchServices(activeQuery.value) : getServices()
);

const columns = [
  { label: 'Service Name', field: 'name' },
  { label: 'Service Description', field: 'description' },
  { label: 'Status', field: 'status' }
];

onMounted(execute);

function handleSubmitForm() {
  if (searchBy.value === 'Service Name') {
    if (!name.value) return;
    activeQuery.value = { searchBy: 'name', name: name.value };
  } else {
    if (!description.value) return;
    activeQuery.value = { searchBy: 'description', description: description.value };
  }
  execute();
}

function clearSearch() {
  name.value = '';
  description.value = '';
  activeQuery.value = null;
  execute();
}

const openService = (service) => router.push({ name: 'servicedetails', params: { id: service._id } });
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Find Services</h1>
    <div class="px-10 pt-20">
      <form
        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10"
        @submit.prevent="handleSubmitForm"
      >
        <h2 class="text-2xl font-bold">Search Service By</h2>
        <select v-model="searchBy" aria-label="Search service by" class="form-input">
          <option value="Service Name">Service Name</option>
          <option value="Service Description">Service Description</option>
        </select>
        <input
          v-if="searchBy === 'Service Name'"
          v-model="name"
          type="text"
          class="form-input"
          placeholder="Enter service name"
          aria-label="Service name"
        />
        <input
          v-else
          v-model="description"
          type="text"
          class="form-input"
          placeholder="Enter service description"
          aria-label="Service description"
        />
        <div class="md:col-start-3 md:col-span-2 mt-5 flex gap-4">
          <button class="border border-red-700 bg-white text-red-700 rounded" type="button" @click="clearSearch">
            Clear Search
          </button>
          <button class="bg-red-700 text-white rounded" type="submit">Search Service</button>
        </div>
      </form>
    </div>

    <hr class="mt-10 mb-10" />
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10 mb-10">
      <div class="ml-10">
        <h2 class="text-2xl font-bold">List of Services</h2>
        <h3 class="italic">Click table row to view service details</h3>
      </div>
      <div class="flex flex-col col-span-2">
        <ApiStatus :loading="loading" :error="error" loading-text="Loading services..." @retry="execute">
          <DataTable
            :columns="columns"
            :rows="services || []"
            :empty-message="activeQuery ? 'No services match your search.' : 'No services have been added yet.'"
            @row-click="openService"
          />
        </ApiStatus>
      </div>
    </div>
  </main>
</template>
