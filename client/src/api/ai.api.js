import axiosClient from './axiosClient';
export default {generateDescription: (data) => axiosClient.post('/ai/generate-description',data)};
