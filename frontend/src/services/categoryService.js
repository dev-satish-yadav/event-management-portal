import { apiClient } from '../api/client';

export const categoryService = {
  getTree(token) {
    return apiClient.get('/category/tree', { token });
  },

  getUserTree(token) {
    return apiClient.get('/category/user/tree', { token });
  },

  create(payload, token) {
    return apiClient.post('/category/create', payload, { token });
  },

  update(id, payload, token) {
    return apiClient.patch(`/category/update/${id}`, payload, { token });
  },

  remove(id, token) {
    return apiClient.delete(`/category/delete/${id}`, { token });
  },
};
