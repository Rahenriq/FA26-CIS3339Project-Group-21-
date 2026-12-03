<!-- Lists clients; users can search and click a row to open the client's details -->
<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getClients, searchClients } from '../api/api';
import { useApi } from '../composables/useApi';
import { fullName } from '../utils/format';
import DataTable from '../components/DataTable.vue';
import ApiStatus from '../components/ApiStatus.vue';

const router = useRouter();

const searchBy = ref('Client Name');
const firstName = ref('');
const lastName = ref('');
const phoneNumber = ref('');

// null = list everything; otherwise the active search query.
// execute() always re-runs the current mode, so Retry repeats whatever failed.
const activeQuery = ref(null);
const { data: clients, loading, error, execute } = useApi(() =>
  activeQuery.value ? searchClients(activeQuery.value) : getClients()
);

const columns = [
  { label: 'Name', field: 'lastName', render: fullName, sortBy: (c) => `${c.lastName} ${c.firstName}` },
  { label: 'Phone number', field: 'phoneNumber.primary' },
  { label: 'City', field: 'address.city' }
];

onMounted(execute);

function handleSubmitForm() {
  if (searchBy.value === 'Client Name') {
    if (!firstName.value && !lastName.value) return;
    activeQuery.value = { searchBy: 'name', firstName: firstName.value, lastName: lastName.value };
  } else {
    if (!phoneNumber.value) return;
    activeQuery.value = { searchBy: 'number', phoneNumber: phoneNumber.value };
  }
  execute();
}

function clearSearch() {
  firstName.value = '';
  lastName.value = '';
  phoneNumber.value = '';
  activeQuery.value = null;
  execute();
}

const openClient = (client) => router.push({ name: 'clientdetails', params: { id: client._id } });
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Find Client</h1>
    <div class="px-10 pt-20">
      <form
        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10"
        @submit.prevent="handleSubmitForm"
      >
        <h2 class="text-2xl font-bold">Search Client By</h2>
        <div class="flex flex-col">
          <select v-model="searchBy" aria-label="Search client by" class="form-input">
            <option value="Client Name">Client Name</option>
            <option value="Client Number">Client Number</option>
          </select>
        </div>
        <template v-if="searchBy === 'Client Name'">
          <input v-model="firstName" type="text" class="form-input" placeholder="Enter first name" aria-label="First name" />
          <input v-model="lastName" type="text" class="form-input" placeholder="Enter last name" aria-label="Last name" />
        </template>
        <input
          v-else
          v-model="phoneNumber"
          type="text"
          class="form-input"
          placeholder="Enter Client Phone Number"
          aria-label="Phone number"
        />
        <div class="md:col-start-3 md:col-span-2 mt-5 flex gap-4">
          <button class="border border-red-700 bg-white text-red-700 rounded" type="button" @click="clearSearch">
            Clear Search
          </button>
          <button class="bg-red-700 text-white rounded" type="submit">Search Client</button>
        </div>
      </form>
    </div>

    <hr class="mt-10 mb-10" />
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10 mb-10">
      <div class="ml-10">
        <h2 class="text-2xl font-bold">List of Clients</h2>
        <h3 class="italic">Click table row to view client details</h3>
      </div>
      <div class="flex flex-col col-span-2">
        <ApiStatus :loading="loading" :error="error" loading-text="Loading clients..." @retry="execute">
          <DataTable
            :columns="columns"
            :rows="clients || []"
            :empty-message="activeQuery ? 'No clients match your search.' : 'No clients have been added yet.'"
            @row-click="openClient"
          />
        </ApiStatus>
      </div>
    </div>
  </main>
</template>
