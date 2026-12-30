/**
 * Format an API error (including express-validator field errors) into a single message.
 */
export function formatApiError(err, fallback = 'Something went wrong. Please try again.') {
  const fieldErrors = err?.data?.errors;
  if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
    return fieldErrors.map((item) => item.msg).join(' • ');
  }
  return err?.message || fallback;
}
