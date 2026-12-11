import api from './api';

export const getPublicEvent = (slug) =>
  api.get(`/public/events/${encodeURIComponent(slug)}`).then((r) => r.data);

export const registerForEvent = (slug, payload) =>
  api.post(`/public/events/${encodeURIComponent(slug)}/register`, payload).then((r) => r.data);