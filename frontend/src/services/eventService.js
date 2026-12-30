import { apiClient } from '../api/client';

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

export const eventService = {
  list(params, token) {
    return apiClient.get(`/event/list${buildQueryString(params)}`, { token });
  },

  getById(id, token) {
    return apiClient.get(`/event/get/${id}`, { token });
  },

  create(formData, token) {
    return apiClient.post('/event/create', formData, { token });
  },

  update(id, formData, token) {
    return apiClient.patch(`/event/update/${id}`, formData, { token });
  },

  remove(id, token) {
    return apiClient.delete(`/event/delete/${id}`, { token });
  },

  listForUser(params, token) {
    return apiClient.get(`/event/user/list${buildQueryString(params)}`, { token });
  },

  getForUserById(id, token) {
    return apiClient.get(`/event/user/get/${id}`, { token });
  },
};
