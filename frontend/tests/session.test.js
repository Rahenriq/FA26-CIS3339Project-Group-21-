// Session restore on refresh (F4)
import { describe, test, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import apiClient, { TOKEN_KEY } from '../src/api/api';
import { useLoggedInUserStore } from '../src/store/loggedInUser';

// build an unsigned JWT-shaped token (the frontend only decodes, the server verifies)
const b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const makeToken = (payload) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.sig`;
const inSeconds = (s) => Math.floor(Date.now() / 1000) + s;

describe('restoreSession', () => {
  beforeEach(() => {
    localStorage.clear();
    delete apiClient.defaults.headers.common.Authorization;
    setActivePinia(createPinia());
  });

  test('valid token restores Pinia state and the Authorization header', () => {
    const token = makeToken({ name: 'admin', role: 'editor', orgId: 'x', exp: inSeconds(3600) });
    localStorage.setItem(TOKEN_KEY, token);
    const store = useLoggedInUserStore();
    expect(store.restoreSession()).toBe(true);
    expect(store.isLoggedIn).toBe(true);
    expect(store.role).toBe('editor');
    expect(store.isEditor).toBe(true);
    expect(apiClient.defaults.headers.common.Authorization).toBe(`Bearer ${token}`);
  });

  test('expired token -> clean logged-out state and token removed', () => {
    localStorage.setItem(TOKEN_KEY, makeToken({ role: 'editor', exp: inSeconds(-10) }));
    const store = useLoggedInUserStore();
    expect(store.restoreSession()).toBe(false);
    expect(store.isLoggedIn).toBe(false);
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  test('corrupted token does not crash', () => {
    localStorage.setItem(TOKEN_KEY, 'not-a-jwt');
    const store = useLoggedInUserStore();
    expect(() => store.restoreSession()).not.toThrow();
    expect(store.isLoggedIn).toBe(false);
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  test('logout clears both the stored token and the Pinia state', () => {
    localStorage.setItem(TOKEN_KEY, makeToken({ name: 'u', role: 'viewer', exp: inSeconds(60) }));
    const store = useLoggedInUserStore();
    store.restoreSession();
    store.logout();
    expect(store.isLoggedIn).toBe(false);
    expect(store.role).toBe('');
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(apiClient.defaults.headers.common.Authorization).toBeUndefined();
  });
});
