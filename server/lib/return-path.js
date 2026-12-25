// Pages someone may come back to after signing in. Anything else could lead to another website.
const RETURN_PATH = /^\/(projects\/\d{1,9}|add)$/;

/** Checks an address that came from the visitor. Answers with the hall if it is not allowed. */
export const toReturnPath = (value) =>
  typeof value === 'string' && RETURN_PATH.test(value) ? value : '/';
