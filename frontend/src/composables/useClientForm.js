// Shared state + Vuelidate rules for the client intake form and client details page
import { reactive } from 'vue';
import useVuelidate from '@vuelidate/core';
import { required, email, numeric, minLength, maxLength, helpers } from '@vuelidate/validators';

export const blankClient = () => ({
  firstName: '',
  middleName: '',
  lastName: '',
  email: '',
  phoneNumber: { primary: '', alternate: '' },
  address: { line1: '', line2: '', city: '', county: '', zip: '' }
});

const tenDigits = { numeric, minLength: minLength(10), maxLength: maxLength(10) };

export const clientRules = {
  firstName: { required },
  lastName: { required },
  email: { required, email },
  phoneNumber: {
    primary: { required, ...tenDigits },
    alternate: { optionalTenDigits: helpers.withMessage('Must be exactly 10 digits', (v) => !v || /^\d{10}$/.test(v)) }
  },
  address: {
    city: { required },
    zip: { zip: helpers.withMessage('Zip code must be 5 digits', (v) => !v || /^\d{5}$/.test(v)) }
  }
};

export function useClientForm() {
  const client = reactive(blankClient());
  const v$ = useVuelidate(clientRules, client);

  // copy an API record into the form without losing nested reactivity / missing keys
  function load(record) {
    const base = blankClient();
    Object.assign(client, base, record, {
      phoneNumber: { ...base.phoneNumber, ...(record?.phoneNumber || {}) },
      address: { ...base.address, ...(record?.address || {}) }
    });
  }

  return { client, v$, load };
}
