const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];
// These change nothing that other people can see.
const PRIVATE_CHANGES = /\/(visit|seen|look|read)$/;

/** Calls `onChange()` after every request that changed something in the hall. */
export function announceChanges(onChange) {
  return (req, res, next) => {
    if (!SAFE_METHODS.includes(req.method) && !PRIVATE_CHANGES.test(req.path)) {
      res.on('finish', () => {
        if (res.statusCode < 400) onChange();
      });
    }
    next();
  };
}
