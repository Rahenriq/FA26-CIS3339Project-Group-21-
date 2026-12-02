<!-- The event input fields, shared by the create-event form and the event details page -->
<script setup>
import ServiceChecklist from './ServiceChecklist.vue';

const event = defineModel({ type: Object, required: true });
defineProps({
  v: { type: Object, required: true },
  services: { type: Array, default: () => [] },
  readonly: { type: Boolean, default: false }
});
</script>

<template>
  <fieldset :disabled="readonly">
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <h2 class="text-2xl font-bold">Event Details</h2>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Event Name</span>
          <span class="text-red-600">*</span>
          <input v-model="event.name" type="text" class="form-input" />
        </label>
        <span v-if="v.name.$error" class="text-red-500">{{ v.name.$errors[0].$message }}</span>
      </div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Date</span>
          <span class="text-red-600">*</span>
          <input v-model="event.date" type="date" class="form-input" />
        </label>
        <span v-if="v.date.$error" class="text-red-500">{{ v.date.$errors[0].$message }}</span>
      </div>
      <div></div>
      <div></div>
      <div class="flex col-span-2 flex-col">
        <label class="block">
          <span class="text-gray-700">Description</span>
          <textarea v-model="event.description" rows="2" class="form-input mt-1 block"></textarea>
        </label>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10 mt-10">
      <h2 class="text-2xl font-bold">Services Offered at Event</h2>
      <ServiceChecklist v-model="event.services" :services="services" :disabled="readonly" />
    </div>

    <div class="mt-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <h2 class="text-2xl font-bold">Address</h2>
      <label class="block">
        <span class="text-gray-700">Address Line 1</span>
        <input v-model="event.address.line1" type="text" class="form-input" />
      </label>
      <label class="block">
        <span class="text-gray-700">Address Line 2</span>
        <input v-model="event.address.line2" type="text" class="form-input" />
      </label>
      <label class="block">
        <span class="text-gray-700">City</span>
        <input v-model="event.address.city" type="text" class="form-input" />
      </label>
      <div></div>
      <label class="block">
        <span class="text-gray-700">County</span>
        <input v-model="event.address.county" type="text" class="form-input" />
      </label>
      <label class="block">
        <span class="text-gray-700">Zip Code</span>
        <input v-model="event.address.zip" type="text" class="form-input" />
      </label>
    </div>
  </fieldset>
</template>
