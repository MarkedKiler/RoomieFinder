// Supports positive integers and numbers with up to two decimal places.
// HTML number inputs use a dot as the decimal separator.
export const isValidDecimal = (value, min = 0.01, max = Infinity) => {
  const text = String(value ?? '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return false;
  const number = Number(text);
  return Number.isFinite(number) && number >= min && number <= max;
};

export const formatArea = (value) =>
  new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(Number(value) || 0);
