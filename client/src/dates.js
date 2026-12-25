/** The database keeps UTC times, such as "2026-01-31 09:00:00". */
const parseUtc = (utcTime) => new Date(`${utcTime.replace(' ', 'T')}Z`);

/** For example "January 2026", in the visitor's language. */
export const formatMonth = (utcTime) =>
  parseUtc(utcTime).toLocaleDateString(undefined, { year: 'numeric', month: 'long' });

/** For example "Jan 31, 2026", in the visitor's language. */
export const formatDay = (utcTime) =>
  parseUtc(utcTime).toLocaleDateString(undefined, { dateStyle: 'medium' });
