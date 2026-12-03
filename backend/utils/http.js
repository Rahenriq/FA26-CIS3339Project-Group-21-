// Small helpers shared by the route files

const mongoose = require('mongoose');

// An error that carries the HTTP status the central error handler should use
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const badRequest = (msg) => new HttpError(400, msg);
const notFound = (msg) => new HttpError(404, msg);
const conflict = (msg) => new HttpError(409, msg);

// Express 4 does not forward rejected promises to the error handler; this does.
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const isValidId = (id) =>
  typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id);

// Escape user input before putting it inside a RegExp (prevents ReDoS / regex injection)
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Fields a client is never allowed to set directly through the API
const PROTECTED_FIELDS = ['_id', '__v', 'orgId', 'org', 'orgs', 'attendees', 'createdAt', 'updatedAt'];

function stripProtected(body) {
  const clean = { ...(body || {}) };
  for (const f of PROTECTED_FIELDS) delete clean[f];
  return clean;
}

module.exports = {
  HttpError,
  badRequest,
  notFound,
  conflict,
  asyncHandler,
  isValidId,
  escapeRegex,
  stripProtected
};
