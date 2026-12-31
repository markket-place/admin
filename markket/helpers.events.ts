/**
 * Common fns to format event & attributes
 */

/**
 *
 * @param value
 * @returns
 */
function hasValidTimeZone(value?: string) {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

/**
 *
 * @param value
 * @param timeZone
 * @returns
 */
export function formatEventDate(value?: string, timeZone?: string) {
  if (!value) return '~ TBD ~ ';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  const options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  };

  if (hasValidTimeZone(timeZone)) {
    options.timeZone = timeZone;
  }

  return new Intl.DateTimeFormat('en-US', options).format(parsed);
};

/**
 *
 * @param value
 * @param timeZone
 * @returns
 */
export function formatDateTime(value: string | undefined, timeZone: string) {
  if (!value) return 'Not set';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
    timeZoneName: 'short',
  }).format(parsed);
}

/**
 *
 * @param value
 * @returns
 */
export function isValidTimeZone(value?: string) {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
}
