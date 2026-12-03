<!-- The client input fields, shared by the intake form and the client details page -->
<script setup>
const client = defineModel({ type: Object, required: true });
defineProps({
  v: { type: Object, required: true }, // Vuelidate instance (v$)
  readonly: { type: Boolean, default: false }
});
</script>

<template>
  <fieldset :disabled="readonly">
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <h2 class="text-2xl font-bold">Personal Details</h2>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">First Name</span>
          <span class="text-red-600">*</span>
          <input v-model="client.firstName" type="text" class="form-input" />
        </label>
        <span v-if="v.firstName.$error" class="text-red-500">First Name is required</span>
      </div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Middle Name</span>
          <input v-model="client.middleName" type="text" class="form-input" />
        </label>
      </div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Last Name</span>
          <span class="text-red-600">*</span>
          <input v-model="client.lastName" type="text" class="form-input" />
        </label>
        <span v-if="v.lastName.$error" class="text-red-500">Last Name is required</span>
      </div>
      <div></div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Email</span>
          <span class="text-red-600">*</span>
          <input v-model="client.email" type="email" class="form-input" />
        </label>
        <span v-if="v.email.$error" class="text-red-500">Valid Email is required</span>
      </div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Phone Number</span>
          <span class="text-red-600">*</span>
          <input v-model="client.phoneNumber.primary" type="text" inputmode="numeric" class="form-input" />
        </label>
        <span v-if="v.phoneNumber.primary.$error" class="text-red-500">
          <template v-if="v.phoneNumber.primary.required.$invalid">Phone Number is required</template>
          <template v-else-if="v.phoneNumber.primary.numeric.$invalid">Phone Number must contain only digits</template>
          <template v-else>Phone Number must be exactly 10 digits</template>
        </span>
      </div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Alternative Phone Number</span>
          <input v-model="client.phoneNumber.alternate" type="text" inputmode="numeric" class="form-input" />
        </label>
        <span v-if="v.phoneNumber.alternate.$error" class="text-red-500">
          Alternative phone must be exactly 10 digits
        </span>
      </div>
    </div>

    <div class="mt-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <h2 class="text-2xl font-bold">Address Details</h2>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Address Line 1</span>
          <input v-model="client.address.line1" type="text" class="form-input" />
        </label>
      </div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Address Line 2</span>
          <input v-model="client.address.line2" type="text" class="form-input" />
        </label>
      </div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">City</span>
          <span class="text-red-600">*</span>
          <input v-model="client.address.city" type="text" class="form-input" />
        </label>
        <span v-if="v.address.city.$error" class="text-red-500">City is required</span>
      </div>
      <div></div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">County</span>
          <input v-model="client.address.county" type="text" class="form-input" />
        </label>
      </div>
      <div class="flex flex-col">
        <label class="block">
          <span class="text-gray-700">Zip Code</span>
          <input v-model="client.address.zip" type="text" inputmode="numeric" class="form-input" />
        </label>
        <span v-if="v.address.zip.$error" class="text-red-500">Zip code must be 5 digits</span>
      </div>
    </div>
  </fieldset>
</template>
