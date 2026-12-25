/** Parses a Cookie header into an object. */
export function parseCookies(header = '') {
  const cookies = Object.create(null);
  for (const pair of header.split(';')) {
    const split = pair.indexOf('=');
    if (split > 0) cookies[pair.slice(0, split).trim()] = pair.slice(split + 1).trim();
  }
  return cookies;
}
