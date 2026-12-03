// Shared organization-scoping helper (S1)
//
// Every query on clients, events and services goes through withOrg() so the
// organization filter is never written by hand. The org always comes from the
// verified JWT (req.user.orgId), never from the request body or URL, and it is
// applied LAST so a caller-supplied filter can't override it.

const mongoose = require('mongoose');

function orgIdFrom(req) {
  if (!req.user || !req.user.orgId) {
    // Should be impossible behind requireAuth - fail closed rather than return all orgs
    const err = new Error('Organization context missing');
    err.status = 500;
    throw err;
  }
  // Cast to ObjectId so the same filter also works inside aggregate() pipelines,
  // which (unlike find) don't cast strings for you.
  return new mongoose.Types.ObjectId(req.user.orgId);
}

function withOrg(filter, req) {
  return { ...(filter || {}), orgId: orgIdFrom(req) };
}

module.exports = { withOrg, orgIdFrom };
