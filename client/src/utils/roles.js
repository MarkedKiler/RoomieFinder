export const ROLE_LABELS = {
  user: 'Người tìm trọ',
  landlord: 'Chủ trọ',
  admin: 'Quản trị viên',
};

export const getRoleLabel = (role) => ROLE_LABELS[role] || role || 'Người tìm trọ';
