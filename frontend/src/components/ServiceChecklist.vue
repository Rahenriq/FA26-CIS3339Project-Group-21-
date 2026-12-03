<!-- Checkbox list for choosing the services offered at an event -->
<script setup>
const selected = defineModel({ type: Array, default: () => [] });
defineProps({
  services: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false }
});
</script>

<template>
  <div>
    <ul v-if="services.length" class="space-y-2">
      <li
        v-for="service in services"
        :key="service._id"
        class="rounded-lg border border-gray-300 p-2 hover:bg-gray-100 transition-colors"
      >
        <label class="block w-full h-full">
          <input
            v-model="selected"
            type="checkbox"
            :value="service._id"
            :disabled="disabled || (service.status === 'Inactive' && !selected.includes(service._id))"
            class="rounded border-gray-300 disabled:opacity-50 text-indigo-600 shadow-sm mr-2"
          />
          <span class="font-medium">{{ service.name }}</span>
          <span v-if="service.status === 'Inactive'" class="ml-2 text-xs text-gray-500">(inactive)</span>
        </label>
      </li>
    </ul>
    <p v-else class="text-gray-600">No Active Services Available</p>
  </div>
</template>
