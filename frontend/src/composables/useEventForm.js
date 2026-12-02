// Shared state + Vuelidate rules for the create-event form and event details page
import { reactive, computed } from 'vue';
import useVuelidate from '@vuelidate/core';
import { required, helpers } from '@vuelidate/validators';
import { toDateInput } from '../utils/format';

export const blankEvent = () => ({
  name: '',
  description: '',
  date: '',
  services: [],
  address: { line1: '', line2: '', city: '', county: '', zip: '' }
});

const validDate = helpers.withMessage('Event Date must be a valid date', (v) => !v || !isNaN(new Date(v)));
const notBeforeToday = helpers.withMessage(
  'New Event Date cannot be in the past.',
  (v) => !v || v >= new Date().toISOString().split('T')[0]
);

export function useEventForm({ isNew = false } = {}) {
  const event = reactive(blankEvent());
  const rules = computed(() => ({
    name: { required: helpers.withMessage('Event Name is required', required) },
    date: {
      required: helpers.withMessage('Event Date is required', required),
      validDate,
      ...(isNew ? { notBeforeToday } : {})
    }
  }));
  const v$ = useVuelidate(rules, event);

  function load(record) {
    const base = blankEvent();
    Object.assign(event, base, record, {
      date: toDateInput(record?.date),
      services: (record?.services || []).map(String),
      address: { ...base.address, ...(record?.address || {}) }
    });
  }

  // only the editable fields are sent to the API (attendees change via register/deregister)
  const payload = () => ({
    name: event.name,
    description: event.description,
    date: event.date,
    services: event.services,
    address: event.address
  });

  return { event, v$, load, payload };
}
