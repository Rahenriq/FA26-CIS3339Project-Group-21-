// useApi composable (F2)
import { describe, test, expect } from 'vitest';
import { useApi } from '../src/composables/useApi';

const deferred = () => {
  let resolve, reject;
  const promise = new Promise((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
};

describe('useApi', () => {
  test('starts empty', () => {
    const { data, loading, error } = useApi(() => Promise.resolve(1));
    expect(data.value).toBeNull();
    expect(loading.value).toBe(false);
    expect(error.value).toBeNull();
  });

  test('success: loading true while in flight, then data set', async () => {
    const d = deferred();
    const { data, loading, error, execute } = useApi(() => d.promise);
    const p = execute();
    expect(loading.value).toBe(true);
    d.resolve([{ _id: 1 }]);
    await p;
    expect(loading.value).toBe(false);
    expect(data.value).toEqual([{ _id: 1 }]);
    expect(error.value).toBeNull();
  });

  test('failure: error is the readable message, data stays null', async () => {
    const { data, loading, error, execute } = useApi(() =>
      Promise.reject(new Error('Unable to reach the server'))
    );
    await execute();
    expect(error.value).toBe('Unable to reach the server');
    expect(data.value).toBeNull();
    expect(loading.value).toBe(false);
  });

  test('retry clears the error and succeeds', async () => {
    let fail = true;
    const { data, error, execute } = useApi(() =>
      fail ? Promise.reject(new Error('down')) : Promise.resolve('ok')
    );
    await execute();
    expect(error.value).toBe('down');
    fail = false;
    await execute();
    expect(error.value).toBeNull();
    expect(data.value).toBe('ok');
  });

  test('a slow earlier response never overwrites a newer one', async () => {
    const slow = deferred();
    const fast = deferred();
    const calls = [slow, fast];
    const { data, execute } = useApi(() => calls.shift().promise);
    const first = execute();
    const second = execute();
    fast.resolve('new');
    await second;
    slow.resolve('old');
    await first;
    expect(data.value).toBe('new');
  });
});
