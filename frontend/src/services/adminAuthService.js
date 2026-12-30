import { apiClient } from '../api/client';

export const adminAuthService = {
  login(credentials) {
    return apiClient.post('/admin/login', credentials);
  },
};
