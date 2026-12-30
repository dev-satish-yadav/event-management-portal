import { apiClient } from '../api/client';

export const userAuthService = {
  register(payload) {
    return apiClient.post('/user/create', payload);
  },

  login(credentials) {
    return apiClient.post('/user/login', credentials);
  },
};
