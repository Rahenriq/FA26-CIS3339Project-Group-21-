// useApi(apiCall) - small async-state composable (F2)
//
//   const { data, loading, error, execute } = useApi(() => api.getClients())
//
//   data     result of the last successful call (null until then)
//   loading  true while a request is in flight
//   error    short human-readable string on failure, null otherwise
//   execute  runs the call (on mount, after a search, or as a retry)
//
// Messages come from the Axios interceptor in api.js; this composable only stores them.
// If execute() is called again before an earlier call finishes, the earlier result is
// ignored, so a slow first response can never overwrite newer rows.
import { ref, shallowRef } from 'vue';

export function useApi(apiCall) {
  const data = shallowRef(null);
  const loading = ref(false);
  const error = ref(null);
  let latest = 0;

  async function execute(...args) {
    const callId = ++latest;
    loading.value = true;
    error.value = null;
    try {
      const result = await apiCall(...args);
      if (callId === latest) data.value = result;
      return result;
    } catch (err) {
      if (callId === latest) error.value = err?.message || 'Something went wrong';
      return undefined;
    } finally {
      if (callId === latest) loading.value = false;
    }
  }

  return { data, loading, error, execute };
}
