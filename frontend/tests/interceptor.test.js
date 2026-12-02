// Central Axios error handling (F2)
import { describe, test, expect, vi, beforeEach } from 'vitest';
import apiClient, { setUnauthorizedHandler, setAuthHeader, TOKEN_KEY, getClients, loginUser } from '../src/api/api';

// replace the HTTP layer so no server is needed
function respondWith(handler) {
  apiClient.defaults.adapter = (config) =>
    new Promise((resolve, reject) => {
      const { status, data, network } = handler(config);
      if (network) {
        const err = new Error('Network Error');
        err.config = config;
        err.code = 'ERR_NETWORK';
        return reject(err);
      }
      const response = { status, data, headers: {}, config, statusText: '' };
      if (status >= 200 && status < 300) return resolve(response);
      const err = new Error(`Request failed with status code ${status}`);
      err.config = config;
      err.response = response;
      reject(err);
    });
}

describe('response interceptor', () => {
  beforeEach(() => localStorage.clear());

  test('network failure -> "Unable to reach the server"', async () => {
    respondWith(() => ({ network: true }));
    await expect(getClients()).rejects.toThrow('Unable to reach the server');
  });

  test('server error body { error } becomes the message (never [object Object])', async () => {
    respondWith(() => ({ status: 400, data: { error: 'Last name is required' } }));
    await expect(getClients()).rejects.toThrow('Last name is required');
  });

  test('401 clears the token and calls the unauthorized handler', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    localStorage.setItem(TOKEN_KEY, 'abc');
    setAuthHeader('abc');
    respondWith(() => ({ status: 401, data: { error: 'Invalid or expired token' } }));
    await expect(getClients()).rejects.toThrow('Invalid or expired token');
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(apiClient.defaults.headers.common.Authorization).toBeUndefined();
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  test('a failed login (401) shows the message but does not trigger the logout redirect', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    respondWith(() => ({ status: 401, data: { error: 'Invalid username or password' } }));
    await expect(loginUser('x', 'y')).rejects.toThrow('Invalid username or password');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
