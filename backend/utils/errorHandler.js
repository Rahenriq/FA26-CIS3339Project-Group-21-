// Centralized error handling (B2)
//
// Every error leaves the API in the same shape: { "error": "Human readable message" }
// Stack traces, raw Mongo errors and secrets are logged on the server only.

const mongoose = require('mongoose');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = 500;
  let message = 'An unexpected error occurred';

  if (err.status && err.status < 500) {
    // HttpError thrown on purpose by a route (400, 404, 409 ...)
    status = err.status;
    message = err.message;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.type === 'entity.parse.failed') {
    // malformed JSON body (thrown by express.json())
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (err.code === 11000) {
    status = 409;
    message = 'A record with the same unique value already exists';
  }

  if (status >= 500) {
    // full detail stays in the server log
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  res.status(status).json({ error: message });
}

// Anything that didn't match a route
function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
}

module.exports = { errorHandler, notFoundHandler };
