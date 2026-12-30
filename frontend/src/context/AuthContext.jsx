import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '../constants';
import { adminAuthService } from '../services';

const AuthContext = createContext(null);

function readStoredAdmin() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_PROFILE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [adminToken, setAdminToken] = useState(
    () => localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN) || ''
  );
  const [admin, setAdmin] = useState(() => readStoredAdmin());

  const loginAdmin = useCallback(async ({ email, password }) => {
    const response = await adminAuthService.login({ email, password });
    const token = response?.data?.token;
    const adminData = response?.data?.admin;

    if (!token) {
      throw new Error('Authentication token was not returned by the server');
    }

    localStorage.setItem(STORAGE_KEYS.ADMIN_TOKEN, token);
    if (adminData) {
      localStorage.setItem(STORAGE_KEYS.ADMIN_PROFILE, JSON.stringify(adminData));
    }

    setAdminToken(token);
    setAdmin(adminData || null);
    return response;
  }, []);

  const logoutAdmin = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.ADMIN_PROFILE);
    setAdminToken('');
    setAdmin(null);
  }, []);

  const value = useMemo(
    () => ({
      admin,
      adminToken,
      isAdminAuthenticated: Boolean(adminToken),
      loginAdmin,
      logoutAdmin,
    }),
    [admin, adminToken, loginAdmin, logoutAdmin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
