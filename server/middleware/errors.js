import { HttpError } from '../lib/http-error.js';

export function handleNotFound(_req, _res) {
  throw new HttpError(404, 'Not found.');
}

// Express recognises error handlers by their four parameters.
export function handleErrors(error, _req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  // Express marks its own request errors, such as malformed JSON, with a 4xx status.
  if (error.status >= 400 && error.status < 500) {
    res.status(error.status).json({ error: 'That request was not valid.' });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'Something broke on our side.' });
}
