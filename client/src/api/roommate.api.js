import axiosClient from './axiosClient';

const roommateApi = {
  getPosts: (params) => axiosClient.get('/roommates', { params }),
  createPost: (data) => axiosClient.post('/roommates', data),
  deletePost: (id) => axiosClient.delete(`/roommates/${id}`),
};

export default roommateApi;
