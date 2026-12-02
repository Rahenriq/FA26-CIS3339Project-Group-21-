// Event dates are stored at 00:00 UTC, so they are formatted in UTC to avoid
// showing the previous day in US time zones.
export function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d)) return '';
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${month}/${day}/${d.getUTCFullYear()}`;
}

// 'YYYY-MM-DD' for <input type="date">
export function toDateInput(date) {
  if (!date) return '';
  const d = new Date(date);
  return isNaN(d) ? '' : d.toISOString().substring(0, 10);
}

export const fullName = (c) => [c?.firstName, c?.lastName].filter(Boolean).join(' ');
