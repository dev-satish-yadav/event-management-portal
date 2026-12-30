/**
 * Convert an ISO date string into the format expected by <input type="datetime-local">
 * (YYYY-MM-DDTHH:mm in the user's local timezone).
 */
export function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * Convert a <input type="datetime-local"> string into an ISO 8601 UTC string for the API.
 */
export function toIsoString(dateTimeLocal) {
  if (!dateTimeLocal) return '';
  const date = new Date(dateTimeLocal);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString();
}

/**
 * Format an ISO date string for human-readable display.
 */
export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
