export const reIsoDate = /^\d\d\d\d-\d\d-\d\d/;

/**
 * Parse a string YYYY-MM-DD and return Date. Years before 100 are rejected:
 * no reading or learning schedule is meaningful for them, and @hebcal/core
 * switches the weekly portion and daily learning off there.
 * @param {string} str
 * @return {Date}
 */
export function isoDateStringToDate(str) {
  if (!reIsoDate.test(str)) {
    throw new SyntaxError(`Date does not match format YYYY-MM-DD: ${str}`);
  }
  const yy = Number.parseInt(str, 10);
  if (yy < 100) {
    throw new RangeError(`Year must be 100 or later: ${str}`);
  }
  const mm = Number.parseInt(str.substring(5, 7), 10);
  const dd = Number.parseInt(str.substring(8, 10), 10);
  return new Date(yy, mm - 1, dd);
}

/**
 * @param {URLSearchParams} searchParams
 * @return {{start: Date, end: Date}}
 */
export function getStartAndEnd(searchParams) {
  const startStr = searchParams.get('start');
  if (!startStr) {
    throw new SyntaxError('Missing required \'start\' query parameter');
  }
  const endStr = searchParams.get('end');
  if (!endStr) {
    throw new SyntaxError('Missing required \'end\' query parameter');
  }
  const start = isoDateStringToDate(startStr);
  const end = isoDateStringToDate(endStr);
  return { start, end };
}
