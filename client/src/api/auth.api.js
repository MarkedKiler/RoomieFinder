import axiosClient from './axiosClient';

const authApi = {
  register: (data) => axiosClient.post('/auth/register', data),
  verifyEmail: (data) => axiosClient.post('/auth/verify-email', data),
  resendVerification: (data) => axiosClient.post('/auth/resend-verification', data),
  login: (data) => axiosClient.post('/auth/login', data),
  getMe: () => axiosClient.get('/auth/me'),
};

export default authApi;
