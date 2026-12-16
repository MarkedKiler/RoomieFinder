import axiosClient from './axiosClient';

const commentApi = {
  list: (targetType, targetId) =>
    axiosClient.get('/comments', { params: { targetType, targetId } }),
  create: (data) => axiosClient.post('/comments', data),
  remove: (id) => axiosClient.delete(`/comments/${id}`),
};

export default commentApi;
