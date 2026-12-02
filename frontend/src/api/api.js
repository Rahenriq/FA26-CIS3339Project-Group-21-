// All calls to the backend REST API.
//
// Error handling is centralized in ONE response interceptor (F2): every failed
// request rejects with an Error whose .message is already a short, human-readable
// string, so components never translate errors themselves.
import axios from 'axios';

export const TOKEN_KEY = 'authToken';

const apiClient = axios.create({
  // VITE_ROOT_API is read at build time from frontend/.env (see README)
  baseURL: import.meta.env.VITE_ROOT_API,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000
});

// ---------------------------------------------------------------- auth header
export function setAuthHeader(token) {
  apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

export function removeAuthHeader() {
  delete apiClient.defaults.headers.common['Authorization'];
}

// ---------------------------------------------------------------- interceptor
// Called on any 401 (except the login request itself). main.js registers a handler
// that clears the Pinia session and redirects to /login - kept as a callback so this
// module doesn't import the store/router (which would be a circular import).
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export function toErrorMessage(error) {
  if (!error.response) {
    return error.code === 'ECONNABORTED' ? 'The server took too long to respond' : 'Unable to reach the server';
  }
  const body = error.response.data;
  if (typeof body === 'string' && body.trim() && !body.trim().startsWith('<')) return body;
  if (body && typeof body === 'object') {
    if (typeof body.error === 'string') return body.error;
    if (typeof body.message === 'string') return body.message;
  }
  return `Request failed (${error.response.status})`;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) return Promise.reject(error);

    const status = error.response?.status ?? null;
    const isLoginRequest = error.config?.url?.includes('/users/login');

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem(TOKEN_KEY);
      removeAuthHeader();
      onUnauthorized();
    }

    const normalized = new Error(toErrorMessage(error));
    normalized.status = status;
    return Promise.reject(normalized);
  }
);

// Helper: every API function just returns the response body
const get = (url, config) => apiClient.get(url, config).then((r) => r.data);
const post = (url, body) => apiClient.post(url, body).then((r) => r.data);
const put = (url, body, config) => apiClient.put(url, body, config).then((r) => r.data);
const del = (url) => apiClient.delete(url).then((r) => r.data);

// ---------------------------------------------------------------- login
export async function loginUser(username, password) {
  const { token } = await post('/users/login', { username, password });
  localStorage.setItem(TOKEN_KEY, token);
  setAuthHeader(token);
  return token;
}

export function logoutUser() {
  localStorage.removeItem(TOKEN_KEY);
  removeAuthHeader();
}

// ---------------------------------------------------------------- org
export const getOrgName = () => get('/org');

// ---------------------------------------------------------------- events
export const getEvents = () => get('/events');
export const getEventById = (id) => get(`/events/id/${id}`);
export const searchEvents = (query) =>
  get('/events/search', {
    params:
      query.searchBy === 'date'
        ? { searchBy: 'date', eventDate: query.eventDate || '' }
        : { searchBy: 'name', name: query.name || '' }
  });
export const getClientEvents = (id) => get(`/events/client/${id}`);
export const getNonClientEvents = (id) => get(`/events/client/${id}/not-registered`);
export const getEventAttendees = (id) => get(`/events/attendees/${id}`);
export const getEventsByServiceId = (id) => get(`/events/service/${id}`);
export const createEvent = (eventData) => post('/events', eventData);
export const updateEvent = (id, eventData) => put(`/events/update/${id}`, eventData);
export const deleteEvent = (id) => del(`/events/${id}`);
export const getAttendance = () => get('/events/attendance');

// registration (B1): resolves to { message, ... } for both first-time and repeat calls
export const registerAttendee = (eventId, clientId) =>
  put('/events/register', {}, { params: { event: eventId, client: clientId } });
export const deregisterAttendee = (eventId, clientId) =>
  put('/events/deregister', {}, { params: { event: eventId, client: clientId } });

// ---------------------------------------------------------------- clients
export const getClients = () => get('/clients');
export const getClientById = (id) => get(`/clients/id/${id}`);
export const searchClients = (query) =>
  get('/clients/search', {
    params:
      query.searchBy === 'number'
        ? { searchBy: 'number', phoneNumber: query.phoneNumber || '' }
        : { searchBy: 'name', firstName: query.firstName || '', lastName: query.lastName || '' }
  });
export const createClient = (client) => post('/clients', client);
export const updateClient = (id, client) => put(`/clients/update/${id}`, client);
export const deleteClientbyId = (id) => del(`/clients/${id}`);
export const getClientsByZipCode = () => get('/clients/byzip');

// ---------------------------------------------------------------- services
export const getServices = () => get('/services');
export const getServiceById = (id) => get(`/services/id/${id}`);
export const searchServices = (query) =>
  get('/services/search', {
    params:
      query.searchBy === 'description'
        ? { searchBy: 'description', description: query.description || '' }
        : { searchBy: 'name', name: query.name || '' }
  });
export const createService = (service) => post('/services', service);
export const updateService = (id, service) => put(`/services/update/${id}`, service);
export const deleteService = (id) => del(`/services/${id}`);

export default apiClient;
