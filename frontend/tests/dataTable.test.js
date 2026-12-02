// Reusable DataTable (F3)
import { describe, test, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import DataTable from '../src/components/DataTable.vue';

const rows = Array.from({ length: 17 }, (_, i) => ({ _id: String(i), name: `Row ${String(i).padStart(2, '0')}`, n: i }));
const columns = [{ label: 'Name', field: 'name' }, { label: 'N', field: 'n' }];
const bodyText = (w) => w.findAll('tbody tr').map((tr) => tr.find('td').text());

describe('DataTable', () => {
  test('paginates 10 per page with "Showing X-Y of Z"', async () => {
    const w = mount(DataTable, { props: { columns, rows } });
    expect(w.findAll('tbody tr')).toHaveLength(10);
    expect(w.get('[data-test=range]').text()).toBe('Showing 1-10 of 17');
    await w.findAll('button').find((b) => b.text() === 'Next').trigger('click');
    expect(w.findAll('tbody tr')).toHaveLength(7);
    expect(w.get('[data-test=range]').text()).toBe('Showing 11-17 of 17');
  });

  test('header click cycles asc -> desc -> unsorted', async () => {
    const w = mount(DataTable, { props: { columns, rows } });
    const header = w.findAll('thead button')[1];
    await header.trigger('click');
    expect(bodyText(w)[0]).toBe('Row 00');
    await header.trigger('click');
    expect(bodyText(w)[0]).toBe('Row 16');
    await header.trigger('click');
    expect(bodyText(w)[0]).toBe('Row 00');
    expect(w.findAll('th')[1].attributes('aria-sort')).toBe('none');
  });

  test('new rows (e.g. a search) reset to page 1 - no stale rows', async () => {
    const w = mount(DataTable, { props: { columns, rows } });
    await w.findAll('button').find((b) => b.text() === 'Next').trigger('click');
    await w.setProps({ rows: rows.slice(0, 3) });
    await nextTick();
    expect(bodyText(w)).toEqual(['Row 00', 'Row 01', 'Row 02']);
    expect(w.get('[data-test=range]').text()).toBe('Showing 1-3 of 3');
  });

  test('shows the empty message when there are no rows', () => {
    const w = mount(DataTable, { props: { columns, rows: [], emptyMessage: 'No clients found.' } });
    expect(w.get('[data-test=empty-row]').text()).toBe('No clients found.');
  });
});
