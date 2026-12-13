import axiosClient from './axiosClient';

const roomApi = {
  getFilters: () => axiosClient.get('/rooms/filters'),
  getRooms: (params) => axiosClient.get('/rooms', { params }),
  getRoomById: (id) => axiosClient.get(`/rooms/${id}`),
  createRoom: (data) => axiosClient.post('/rooms', data),
  getMyRooms: () => axiosClient.get('/rooms/mine'),
  updateRoom: (id,data) => axiosClient.put(`/rooms/${id}`,data),
  updateStatus: (id,status) => axiosClient.patch(`/rooms/${id}/status`,{status}),
  deleteRoom: (id) => axiosClient.delete(`/rooms/${id}`),
};

export default roomApi;
