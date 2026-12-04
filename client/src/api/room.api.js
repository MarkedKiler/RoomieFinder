import axiosClient from './axiosClient';

const roomApi = {
  getFilters: () => axiosClient.get('/rooms/filters'),
  getRooms: (params) => axiosClient.get('/rooms', { params }),
  getRoomById: (id) => axiosClient.get(`/rooms/${id}`),
  createRoom: (data) => axiosClient.post('/rooms', data),
};

export default roomApi;
