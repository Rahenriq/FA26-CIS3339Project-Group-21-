<!--
  Reusable data table (F3) with client-side sorting and pagination.

  Props
    columns  [{ label, field, render?(row), sortBy?(row) }]
             field   - key (dot paths ok, e.g. 'address.city'); also the default sort value
             render  - optional custom display text
             sortBy  - optional custom sort value (e.g. a date) when render changes the text
    rows     array of row objects (already loaded)
    pageSize rows per page (default 10)
    emptyMessage text for the "No results" row
  Emits
    row-click(row)
-->
<script setup>
import { ref, computed, watch } from 'vue';

const props = defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, default: () => [] },
  pageSize: { type: Number, default: 10 },
  emptyMessage: { type: String, default: 'No results' }
});
const emit = defineEmits(['row-click']);

const sortField = ref(null);
const sortDir = ref(null); // null -> 'asc' -> 'desc' -> null
const page = ref(1);

// supports nested fields like 'address.city'
function getValue(row, field) {
  return field.split('.').reduce((obj, key) => obj?.[key], row);
}

function cellValue(row, col) {
  return col.render ? col.render(row) : getValue(row, col.field);
}

function sortValue(row, col) {
  return col.sortBy ? col.sortBy(row) : getValue(row, col.field);
}

function toggleSort(col) {
  if (sortField.value !== col.field) {
    sortField.value = col.field;
    sortDir.value = 'asc';
  } else if (sortDir.value === 'asc') {
    sortDir.value = 'desc';
  } else {
    sortField.value = null;
    sortDir.value = null;
  }
}

function compare(a, b) {
  const empty = (v) => v == null || v === '';
  if (empty(a) && empty(b)) return 0;
  if (empty(a)) return 1; // empty values always sort last
  if (empty(b)) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

const sortedRows = computed(() => {
  const rows = Array.isArray(props.rows) ? props.rows : [];
  const col = props.columns.find((c) => c.field === sortField.value);
  if (!col) return rows;
  const dir = sortDir.value === 'asc' ? 1 : -1;
  // copy first so we never mutate the parent's array
  return [...rows].sort((a, b) => {
    const va = sortValue(a, col);
    const vb = sortValue(b, col);
    // keep empties last in both directions
    if (va == null || va === '' || vb == null || vb === '') return compare(va, vb);
    return dir * compare(va, vb);
  });
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil(sortedRows.value.length / props.pageSize))
);
const pagedRows = computed(() => {
  const start = (page.value - 1) * props.pageSize;
  return sortedRows.value.slice(start, start + props.pageSize);
});
const rangeStart = computed(() =>
  sortedRows.value.length === 0 ? 0 : (page.value - 1) * props.pageSize + 1
);
const rangeEnd = computed(() => Math.min(page.value * props.pageSize, sortedRows.value.length));

// new data (e.g. after a search) -> back to page 1, so no stale page is shown
watch(
  () => props.rows,
  () => {
    page.value = 1;
  }
);
// re-sorting -> back to page 1
watch([sortField, sortDir], () => {
  page.value = 1;
});
// safety net: never sit on a page that no longer exists
watch(totalPages, (n) => {
  if (page.value > n) page.value = n;
});

function ariaSort(col) {
  if (sortField.value !== col.field) return 'none';
  return sortDir.value === 'asc' ? 'ascending' : 'descending';
}

const rowKey = (row, i) => row._id ?? `${page.value}-${i}`;
</script>

<template>
  <div>
    <table class="min-w-full shadow-md rounded">
      <thead class="bg-gray-50 text-xl">
        <tr>
          <th
            v-for="col in columns"
            :key="col.field"
            class="p-4 text-left select-none"
            :aria-sort="ariaSort(col)"
            scope="col"
          >
            <button
              type="button"
              class="sort-btn font-bold text-left"
              :title="`Sort by ${col.label}`"
              @click="toggleSort(col)"
            >
              {{ col.label }}
              <span class="text-sm text-gray-500" aria-hidden="true">
                {{ sortField === col.field ? (sortDir === 'asc' ? '▲' : '▼') : '↕' }}
              </span>
            </button>
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-300">
        <tr v-if="pagedRows.length === 0" data-test="empty-row">
          <td :colspan="columns.length" class="p-4 text-center italic text-gray-500">
            {{ emptyMessage }}
          </td>
        </tr>
        <tr
          v-for="(row, i) in pagedRows"
          :key="rowKey(row, i)"
          class="cursor-pointer hover:bg-red-50"
          tabindex="0"
          @click="emit('row-click', row)"
          @keyup.enter="emit('row-click', row)"
        >
          <td v-for="col in columns" :key="col.field" class="p-2 text-left">
            {{ cellValue(row, col) }}
          </td>
        </tr>
      </tbody>
    </table>

    <div class="flex items-center justify-between mt-3 text-sm">
      <span data-test="range">Showing {{ rangeStart }}-{{ rangeEnd }} of {{ sortedRows.length }}</span>
      <div class="flex gap-2 items-center">
        <button
          type="button"
          class="border rounded px-3 py-1 disabled:opacity-40"
          :disabled="page <= 1"
          @click="page--"
        >
          Previous
        </button>
        <span class="px-2 py-1">Page {{ page }} of {{ totalPages }}</span>
        <button
          type="button"
          class="border rounded px-3 py-1 disabled:opacity-40"
          :disabled="page >= totalPages"
          @click="page++"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sort-btn {
  padding: 0;
  background: none;
}
</style>
