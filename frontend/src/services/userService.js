import { apiClient } from '../api/client';

export const userService = {
  listForAdmin(params, token) {
    return apiClient.get('/user/admin/list', { params, token });
  },
};
