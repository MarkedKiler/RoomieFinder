import axiosClient from './axiosClient';
export default {
  list: () => axiosClient.get('/saved-rooms'),
  save: (roomId) => axiosClient.post(`/saved-rooms/${roomId}`),
  remove: (roomId) => axiosClient.delete(`/saved-rooms/${roomId}`),
};
