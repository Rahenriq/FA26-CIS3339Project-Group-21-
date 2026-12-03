<!-- View / update one client, and manage the client's event registrations -->
<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import VueMultiselect from 'vue-multiselect';
import 'vue-multiselect/dist/vue-multiselect.css';
import {
  getClientById,
  getClientEvents,
  getNonClientEvents,
  registerAttendee,
  deregisterAttendee,
  updateClient,
  deleteClientbyId
} from '../api/api';
import { useLoggedInUserStore } from '../store/loggedInUser';
import { useClientForm } from '../composables/useClientForm';
import { useApi } from '../composables/useApi';
import { formatDate } from '../utils/format';
import ClientFields from '../components/ClientFields.vue';
import ApiStatus from '../components/ApiStatus.vue';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const user = useLoggedInUserStore();

const clientId = route.params.id;
const { client, v$, load } = useClientForm();

const clientEvents = ref([]); // events the client is registered for
const eventsFiltered = ref([]); // events the client could be added to
const eventsSelected = ref([]);
const busy = ref(false);

// initial load of the client record
const clientLoad = useApi(() => getClientById(clientId));

async function refreshEvents() {
  try {
    const [mine, others] = await Promise.all([getClientEvents(clientId), getNonClientEvents(clientId)]);
    clientEvents.value = mine;
    eventsFiltered.value = others;
  } catch (err) {
    toast.error(err.message);
  }
}

async function loadAll() {
  const record = await clientLoad.execute();
  if (record) {
    load(record);
    await refreshEvents();
  }
}
onMounted(loadAll);

const nameWithDate = ({ name, date }) => `${name} (${formatDate(date)})`;

async function removeClientFromEvent(eventId) {
  try {
    const res = await deregisterAttendee(eventId, clientId);
    toast.success(res.message);
  } catch (err) {
    toast.error(err.message);
  }
  await refreshEvents();
}

async function addClientToEvent() {
  busy.value = true;
  const results = await Promise.allSettled(
    eventsSelected.value.map((event) => registerAttendee(event._id, clientId))
  );
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length) toast.error(failed[0].reason.message);
  const added = results.length - failed.length;
  if (added) toast.success(`Client added to ${added} event${added > 1 ? 's' : ''}`);
  eventsSelected.value = [];
  await refreshEvents();
  busy.value = false;
}

async function submitUpdateClient() {
  if (!(await v$.value.$validate())) {
    toast.error('Please fix the highlighted fields');
    return;
  }
  busy.value = true;
  try {
    await updateClient(clientId, client);
    toast.success('Client updated successfully');
    router.push('/findclient');
  } catch (err) {
    toast.error(err.message);
  } finally {
    busy.value = false;
  }
}

async function submitDeleteClient() {
  if (!window.confirm(`Delete ${client.firstName} ${client.lastName}? This cannot be undone.`)) return;
  busy.value = true;
  try {
    await deleteClientbyId(clientId);
    toast.success('Client deleted successfully');
    router.push('/findclient');
  } catch (err) {
    toast.error(err.message);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main>
    <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">Client Details</h1>
    <div class="px-10 py-20">
      <ApiStatus
        :loading="clientLoad.loading.value"
        :error="clientLoad.error.value"
        loading-text="Loading client..."
        @retry="loadAll"
      >
        <p v-if="!user.isEditor" class="mb-6 italic text-gray-600">
          You have view-only access. Only editors can change client details.
        </p>
        <ClientFields v-model="client" :v="v$" :readonly="!user.isEditor" />

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          <div></div>
          <div class="flex justify-between mt-10 mr-20">
            <button
              type="button"
              class="bg-green-700 disabled:opacity-50 text-white rounded"
              :disabled="!user.isEditor || busy"
              @click="submitUpdateClient"
            >
              Update Client
            </button>
          </div>
          <div class="flex justify-between mt-10 mr-20">
            <button
              type="button"
              class="bg-red-700 disabled:opacity-50 text-white rounded"
              :disabled="!user.isEditor || busy"
              @click="submitDeleteClient"
            >
              Delete Client
            </button>
          </div>
          <div class="flex justify-between mt-10 mr-20">
            <button type="button" class="border border-red-700 bg-white text-red-700 rounded" @click="router.back()">
              Go back
            </button>
          </div>
        </div>
      </ApiStatus>
    </div>

    <template v-if="clientLoad.data.value">
      <hr class="mt-10 mb-10" />
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10 mr-10 mb-10">
        <div class="ml-10">
          <h2 class="text-2xl font-bold">Events for Client</h2>
          <h3 class="italic">Click table row to view event details</h3>
        </div>
        <div class="flex flex-col col-span-2">
          <table class="min-w-full shadow-md rounded">
            <thead class="bg-gray-50 text-xl">
              <tr>
                <th class="p-4 text-left">Event Name</th>
                <th class="p-4 text-left">Date</th>
                <th v-if="user.isEditor" class="p-4"><span class="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-300">
              <tr v-if="!clientEvents.length">
                <td colspan="3" class="p-4 text-center italic text-gray-500">
                  Not registered for any events
                </td>
              </tr>
              <tr
                v-for="event in clientEvents"
                :key="event._id"
                class="cursor-pointer hover:bg-red-50"
                @click="router.push({ name: 'eventdetails', params: { id: event._id } })"
              >
                <td class="p-2 text-left">{{ event.name }}</td>
                <td class="p-2 text-left">{{ formatDate(event.date) }}</td>
                <td v-if="user.isEditor" class="p-2 text-right">
                  <button
                    type="button"
                    class="text-gray-500 hover:text-black"
                    :title="`Remove from ${event.name}`"
                    @click.stop="removeClientFromEvent(event._id)"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="user.isEditor" class="flex flex-col">
          <VueMultiselect
            v-model="eventsSelected"
            :options="eventsFiltered"
            :custom-label="nameWithDate"
            :multiple="true"
            :close-on-select="true"
            placeholder="Select Events to be added"
            track-by="_id"
          />
          <div class="flex justify-between">
            <button
              type="button"
              class="mt-5 bg-red-700 disabled:opacity-50 text-white rounded"
              :disabled="eventsSelected.length === 0 || busy"
              @click="addClientToEvent"
            >
              Add Client to Selected Events
            </button>
          </div>
        </div>
      </div>
    </template>
  </main>
</template>
