import api from './api';

const d = (promise) => promise.then((r) => r.data);

export const getEvents = (params) => d(api.get('/events', { params }));
export const getEvent = (id) => d(api.get(`/events/${id}`));
export const createEvent = (payload) => d(api.post('/events', payload));
export const updateEvent = (id, payload) => d(api.put(`/events/${id}`, payload));
export const deleteEvent = (id) => d(api.delete(`/events/${id}`));

export const publishEvent = (id) => d(api.patch(`/events/${id}/publish`));
export const unpublishEvent = (id) => d(api.patch(`/events/${id}/unpublish`));
export const closeRegistration = (id) => d(api.patch(`/events/${id}/close-registration`));
export const reopenRegistration = (id) => d(api.patch(`/events/${id}/reopen-registration`));
export const cancelEvent = (id) => d(api.patch(`/events/${id}/cancel`));

export const getLandingPage = (id) => d(api.get(`/events/${id}/landing-page`));
export const saveLandingPage = (id, payload) => d(api.put(`/events/${id}/landing-page`, payload));

export const getForm = (id) => d(api.get(`/events/${id}/registration-form`));
export const saveForm = (id, fields) => d(api.put(`/events/${id}/registration-form`, { fields }));

export const getTickets = (id) => d(api.get(`/events/${id}/tickets`));
export const createTicket = (id, payload) => d(api.post(`/events/${id}/tickets`, payload));
export const updateTicket = (id, ticketId, payload) =>
  d(api.put(`/events/${id}/tickets/${ticketId}`, payload));
export const deleteTicket = (id, ticketId) => d(api.delete(`/events/${id}/tickets/${ticketId}`));

export const getEventStats = (id) => d(api.get(`/events/${id}/stats`));
export const getRegistrations = (id, params) =>
  d(api.get(`/events/${id}/registrations`, { params }));
export const getRegistration = (id, registrationId) =>
  d(api.get(`/events/${id}/registrations/${registrationId}`));

export const uploadImage = (file, folder = 'events') => {
  const fd = new FormData();
  fd.append('image', file);
  return d(api.post('/uploads/image', fd, { params: { folder } }));
};

export const exportRegistrations = (id, params) =>
  api.get(`/events/${id}/registrations/export`, { params, responseType: 'blob' });