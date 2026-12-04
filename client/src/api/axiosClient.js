import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

      if (!isAuthEndpoint) {
        localStorage.removeItem('token');
        window.dispatchEvent(
          new CustomEvent('auth:unauthorized', {
            detail: {
              message:
                error.response?.data?.message ||
                'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
            },
          })
        );
      }
    }

    const message =
      error.response?.data?.message || error.message || 'Đã có lỗi xảy ra, vui lòng thử lại';
    const errors = error.response?.data?.errors || null;

    return Promise.reject({
      status: error.response?.status,
      message,
      errors,
    });
  }
);

export default axiosClient;
