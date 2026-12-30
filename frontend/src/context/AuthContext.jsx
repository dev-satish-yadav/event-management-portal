import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '../constants';
import { adminAuthService, userAuthService } from '../services';

const AuthContext = createContext(null);

function readStoredJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [adminToken, setAdminToken] = useState(
    () => localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN) || ''
  );
  const [admin, setAdmin] = useState(() => readStoredJson(STORAGE_KEYS.ADMIN_PROFILE));

  const [userToken, setUserToken] = useState(
    () => localStorage.getItem(STORAGE_KEYS.USER_TOKEN) || ''
  );
  const [user, setUser] = useState(() => readStoredJson(STORAGE_KEYS.USER_PROFILE));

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

  const loginUser = useCallback(async ({ email, password }) => {
    const response = await userAuthService.login({ email, password });
    const token = response?.data?.token;
    const userData = response?.data?.user;

    if (!token) {
      throw new Error('Authentication token was not returned by the server');
    }

    localStorage.setItem(STORAGE_KEYS.USER_TOKEN, token);
    if (userData) {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(userData));
    }

    setUserToken(token);
    setUser(userData || null);
    return response;
  }, []);

  const registerUser = useCallback(
    async ({ name, email, password, age }) => {
      const payload = { name, email, password };
      if (age !== '' && age !== undefined && age !== null) {
        payload.age = Number(age);
      }
      await userAuthService.register(payload);
      return loginUser({ email, password });
    },
    [loginUser]
  );

  const logoutUser = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.USER_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
    setUserToken('');
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      admin,
      adminToken,
      isAdminAuthenticated: Boolean(adminToken),
      loginAdmin,
      logoutAdmin,
      user,
      userToken,
      isUserAuthenticated: Boolean(userToken),
      loginUser,
      registerUser,
      logoutUser,
    }),
    [
      admin,
      adminToken,
      loginAdmin,
      logoutAdmin,
      user,
      userToken,
      loginUser,
      registerUser,
      logoutUser,
    ]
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
