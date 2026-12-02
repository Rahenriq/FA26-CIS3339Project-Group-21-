<!-- Service input fields, shared by the create-service form and the service details page -->
<script setup>
const service = defineModel({ type: Object, required: true });
defineProps({
  v: { type: Object, required: true },
  readonly: { type: Boolean, default: false }
});
</script>

<template>
  <fieldset :disabled="readonly">
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <h2 class="text-2xl font-bold">Service Details</h2>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Service Name</span>
          <span class="text-red-600">*</span>
          <input v-model="service.name" type="text" class="form-input" />
        </label>
        <span v-if="v.name.$error" class="text-red-500">Service Name is required</span>
      </div>
      <div class="flex flex-col">
        <label>
          <span class="text-gray-700">Description</span>
          <textarea v-model="service.description" class="form-input"></textarea>
        </label>
      </div>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10 mt-10">
      <div></div>
      <div class="flex flex-col" role="radiogroup" aria-label="Service status">
        <span class="text-gray-700">Service Status <span class="text-red-600">*</span></span>
        <div class="mt-1">
          <label class="inline-flex items-center">
            <input v-model="service.status" type="radio" class="form-radio" value="Active" />
            <span class="ml-2">Active</span>
          </label>
          <label class="inline-flex items-center ml-6">
            <input v-model="service.status" type="radio" class="form-radio" value="Inactive" />
            <span class="ml-2">Inactive</span>
          </label>
        </div>
      </div>
    </div>
  </fieldset>
</template>
