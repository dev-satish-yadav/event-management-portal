import { apiClient } from '../api/client';

export const eventService = {
  list(params, token) {
    return apiClient.get('/event/list', { params, token });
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

  remove(id, token, type = 'temporary') {
    return apiClient.delete(`/event/delete/${id}`, { params: { type }, token });
  },

  restore(id, token) {
    return apiClient.patch(`/event/restore/${id}`, undefined, { token });
  },

  listForUser(params, token) {
    return apiClient.get('/event/user/list', { params, token });
  },

  getForUserById(id, token) {
    return apiClient.get(`/event/user/get/${id}`, { token });
  },

  createForUser(formData, token) {
    return apiClient.post('/event/user/create', formData, { token });
  },

  removeForUser(id, token) {
    return apiClient.delete(`/event/user/delete/${id}`, { token });
  },
};
