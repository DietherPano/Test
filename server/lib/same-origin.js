/** Whether a request comes from our own pages. Tools other than browsers send no Origin. */
export function isSameOrigin({ headers: { origin, host } }) {
  return !origin || URL.parse(origin)?.host === host;
}
