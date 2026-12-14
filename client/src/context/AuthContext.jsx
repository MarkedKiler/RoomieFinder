import { createContext, useCallback, useEffect, useState } from 'react';
import authApi from '../api/auth.api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));
  const [authNotice, setAuthNotice] = useState(null);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  useEffect(() => {
    if (!authNotice) return undefined;
    const timer = setTimeout(() => {
      setAuthNotice(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [authNotice]);

  const fetchMe = useCallback(async () => {
    const savedToken = localStorage.getItem('token');
    if (!savedToken) {
      setLoading(false);
      return null;
    }

    try {
      setLoading(true);
      const res = await authApi.getMe();
      setUser(res.data);
      setToken(savedToken);
      return res.data;
    } catch (err) {
      clearAuth();
      if (err?.status === 401) {
        setAuthNotice({
          type: 'error',
          message: err.message || 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
        });
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    const handleUnauthorized = (event) => {
      clearAuth();
      setAuthNotice({
        type: 'error',
        message:
          event?.detail?.message || 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
      });
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [clearAuth]);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const { user: loggedInUser, token: newToken } = res.data;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(loggedInUser);
    setAuthNotice({
      type: 'success',
      message: res.message || 'Đăng nhập thành công!',
    });
    return loggedInUser;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    if (res.data?.token && res.data?.user) {
      localStorage.setItem('token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
    }
    return res.data;
  };

  const verifyEmail = async (payload) => {
    const res = await authApi.verifyEmail(payload);
    const { user: verifiedUser, token: newToken } = res.data;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(verifiedUser);
    setAuthNotice({
      type: 'success',
      message: res.message || 'Xác thực email thành công!',
    });
    return verifiedUser;
  };

  const resendVerification = async (payload) => {
    const res = await authApi.resendVerification(payload);
    return res.data;
  };

  const logout = () => {
    clearAuth();
    setAuthNotice({
      type: 'success',
      message: 'Bạn đã đăng xuất thành công.',
    });
  };

  const updateAuthTokenAndRefresh = async (newToken) => {
    if (newToken) {
      localStorage.setItem('token', newToken);
      setToken(newToken);
    }
    return fetchMe();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        authNotice,
        clearAuthNotice,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        verifyEmail,
        resendVerification,
        logout,
        setUser,
        refreshUser: fetchMe,
        updateAuthTokenAndRefresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
