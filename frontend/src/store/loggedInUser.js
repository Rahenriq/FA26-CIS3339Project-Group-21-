// Pinia store for the login session (F4)
import { defineStore } from 'pinia';
import jwt_decode from 'jwt-decode';
import { loginUser, logoutUser, setAuthHeader, TOKEN_KEY } from '../api/api';

// Returns the decoded payload if the token is well-formed and not expired, else null
export function decodeValidToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const payload = jwt_decode(token);
    if (!payload || typeof payload.exp !== 'number') return null;
    if (payload.exp * 1000 <= Date.now()) return null; // expired
    if (!payload.role) return null;
    return payload;
  } catch {
    return null; // corrupted / not a JWT
  }
}

const emptySession = () => ({ name: '', role: '', isLoggedIn: false });

export const useLoggedInUserStore = defineStore('loggedInUser', {
  state: emptySession,

  getters: {
    isEditor: (state) => state.isLoggedIn && state.role === 'editor'
  },

  actions: {
    // Called once at startup (main.js), before the router runs its first navigation.
    restoreSession() {
      let token = null;
      try {
        token = localStorage.getItem(TOKEN_KEY);
      } catch {
        /* storage unavailable (private mode etc.) - treat as logged out */
      }
      const payload = decodeValidToken(token);
      if (!payload) {
        this.clearSession();
        return false;
      }
      setAuthHeader(token);
      this.$patch({ name: payload.name || '', role: payload.role, isLoggedIn: true });
      return true;
    },

    // Throws an Error with a readable message on failure (from the API interceptor)
    async login(username, password) {
      const token = await loginUser(username, password);
      const payload = decodeValidToken(token);
      if (!payload) {
        this.clearSession();
        throw new Error('Received an invalid login token');
      }
      this.$patch({ name: payload.name || '', role: payload.role, isLoggedIn: true });
    },

    // Clears the stored token, the Axios header and the Pinia state
    clearSession() {
      logoutUser();
      this.$patch(emptySession());
    },

    logout() {
      this.clearSession();
      this.$router?.push('/login');
    }
  }
});
