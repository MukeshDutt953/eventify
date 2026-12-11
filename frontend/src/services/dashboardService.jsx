import api from './api';

export const getStats = () => api.get('/dashboard/stats').then((r) => r.data);

export const getRecentRegistrations = (limit = 8) =>
  api
    .get('/dashboard/recent-registrations', { params: { limit } })
    .then((r) => r.data);