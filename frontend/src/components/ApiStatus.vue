<!-- Loading / error display for a useApi() call. Renders the default slot when neither applies. -->
<script setup>
defineProps({
  loading: { type: Boolean, default: false },
  error: { type: String, default: null },
  loadingText: { type: String, default: 'Loading...' }
});
const emit = defineEmits(['retry']);
</script>

<template>
  <div v-if="error" role="alert" class="rounded border border-red-300 bg-red-50 p-4">
    <p class="font-bold text-red-800">
      <span class="material-icons align-middle mr-1">error_outline</span>
      {{ error }}
    </p>
    <button type="button" class="mt-3 bg-red-700 text-white rounded" @click="emit('retry')">
      Retry
    </button>
  </div>
  <div v-else-if="loading" role="status" class="flex items-center gap-3 p-6 text-gray-500">
    <span class="spinner" aria-hidden="true"></span>
    <span class="animate-pulse text-lg">{{ loadingText }}</span>
  </div>
  <slot v-else />
</template>

<style scoped>
.spinner {
  width: 1.5rem;
  height: 1.5rem;
  border: 3px solid #e5e7eb;
  border-top-color: #c8102e;
  border-radius: 9999px;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
