import { apiClient } from '../api/client';

export const userAuthService = {
  register(payload) {
    return apiClient.post('/user/create', payload);
  },

  login(credentials) {
    return apiClient.post('/user/login', credentials);
  },

  loginFromOtherDevice(credentials) {
    return apiClient.post('/user/login-from-other-device', credentials);
  },

  logout(token) {
    return apiClient.post('/user/logout', undefined, { token });
  },
};
