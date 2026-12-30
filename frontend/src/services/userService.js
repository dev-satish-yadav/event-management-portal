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

export const userService = {
  listForAdmin(params, token) {
    return apiClient.get(`/user/admin/list${buildQueryString(params)}`, { token });
  },
};
