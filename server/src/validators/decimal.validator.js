// Shared precision validation for room prices and areas.
const hasAtMostTwoDecimals = (value, { min = 0.01, max = 999999999999.99 } = {}) => {
  const text = String(value ?? '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return false;
  const number = Number(text);
  return Number.isFinite(number) && number >= min && number <= max;
};
module.exports = { hasAtMostTwoDecimals };
