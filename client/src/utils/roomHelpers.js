const ROOM_PHOTOS = [
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
];

export const getRoomPhoto = (roomId) => {
  const index = Math.abs(Number(roomId) || 0) % ROOM_PHOTOS.length;
  return ROOM_PHOTOS[index];
};

export const formatPrice = (price) => {
  const num = Number(price) || 0;
  // Show exact cents when present instead of rounding a decimal VNĐ price.
  if (!Number.isInteger(num)) {
    return `${num.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} đ/tháng`;
  }
  if (num >= 1000000) {
    const millions = num / 1000000;
    const formatted = Number.isInteger(millions)
      ? millions.toString()
      : millions.toFixed(1).replace(/\.0$/, '');
    return `${formatted} triệu/tháng`;
  }
  if (num >= 1000) {
    return `${Math.round(num / 1000)} nghìn/tháng`;
  }
  return `${num.toLocaleString('vi-VN')} đ/tháng`;
};

export const formatPricePerPerson = (price, people = 2) => {
  const num = Math.round((Number(price) || 0) / people);
  return formatPrice(num).replace('/tháng', '/người');
};
