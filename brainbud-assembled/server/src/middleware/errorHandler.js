// Wrap async route handlers so thrown errors / rejected promises reach the
// error handler instead of crashing or hanging the request.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Throw this from anywhere to return a clean HTTP error.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Final middleware. Express routes everything that errors here.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) {
    console.error(err); // log server faults; client errors are expected noise
  }
  res.status(status).json({ error: err.message || "Internal server error" });
}
