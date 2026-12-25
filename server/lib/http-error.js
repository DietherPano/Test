/** An error whose message is safe to show to the visitor. */
export class HttpError extends Error {
  constructor(status, message, options) {
    super(message, options);
    this.status = status;
  }
}
