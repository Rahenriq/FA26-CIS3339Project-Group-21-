// Reusable authentication / authorization middleware (S1)
//
//   requireAuth           -> 401 if there is no valid JWT
//   requireRole('editor') -> 403 if the logged-in user does not have that role
//
// Usage: router.post('/', requireAuth, requireRole('editor'), handler)

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

function requireAuth(req, res, next) {
  const header = req.header('Authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // A token without a valid orgId can't be scoped to an organization, so it's rejected
    if (!decoded.orgId || !mongoose.Types.ObjectId.isValid(decoded.orgId)) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.user = decoded; // { id, username, role, orgId }
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return function (req, res, next) {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: 'You do not have permission to perform this action' });
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
