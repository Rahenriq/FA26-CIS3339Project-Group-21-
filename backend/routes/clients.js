// API endpoints for the "clients" collection
//
// Pattern used on every route (S1):
//   requireAuth                       - must be logged in
//   requireRole('editor')             - only on routes that change data
//   withOrg(filter, req)              - every query is scoped to the caller's organization

const express = require('express');
const router = express.Router();

const { requireAuth, requireRole } = require('../auth/middleware');
const { withOrg } = require('../utils/withOrg');
const {
  asyncHandler,
  badRequest,
  notFound,
  conflict,
  isValidId,
  escapeRegex,
  stripProtected
} = require('../utils/http');
const { clients, events } = require('../models/models');

// Look up one client in the caller's org, or throw 404
async function findClientOr404(id, req) {
  if (!isValidId(id)) throw notFound('Client not found');
  const client = await clients.findOne(withOrg({ _id: id }, req));
  if (!client) throw notFound('Client not found');
  return client;
}

// GET all clients for the org
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = await clients.find(withOrg({}, req)).sort({ lastName: 1, firstName: 1 });
    res.json(data);
  })
);

// GET clients grouped by zip code (dashboard)
router.get(
  '/byzip',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = await clients.aggregate([
      { $match: withOrg({ 'address.zip': { $exists: true, $ne: '' } }, req) },
      { $group: { _id: '$address.zip', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json(data);
  })
);

// GET search. Ex: '...?firstName=Bob&lastName=&searchBy=name'
router.get(
  '/search',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = {};
    const { searchBy, firstName, lastName, phoneNumber } = req.query;

    switch (searchBy) {
      case 'name':
        if (firstName) filter.firstName = { $regex: escapeRegex(firstName), $options: 'i' };
        if (lastName) filter.lastName = { $regex: escapeRegex(lastName), $options: 'i' };
        break;
      case 'number':
        if (phoneNumber) {
          filter['phoneNumber.primary'] = { $regex: escapeRegex(phoneNumber), $options: 'i' };
        }
        break;
      default:
        throw badRequest('searchBy must be "name" or "number"');
    }

    const data = await clients.find(withOrg(filter, req)).sort({ lastName: 1, firstName: 1 });
    res.json(data);
  })
);

// GET single client by ID  (the reference implementation of the S1 pattern)
router.get(
  '/id/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const client = await findClientOr404(req.params.id, req);
    res.json(client);
  })
);

// POST create new client
router.post(
  '/',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    // orgId always comes from the token, never from the body
    const created = await clients.create(withOrg(stripProtected(req.body), req));
    res.status(201).json(created);
  })
);

// PUT update client
router.put(
  '/update/:id',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    if (!isValidId(req.params.id)) throw notFound('Client not found');
    const updated = await clients.findOneAndUpdate(
      withOrg({ _id: req.params.id }, req),
      stripProtected(req.body),
      { new: true, runValidators: true }
    );
    if (!updated) throw notFound('Client not found');
    res.json(updated);
  })
);

// DELETE client - only allowed if the client is not registered for any event
router.delete(
  '/:id',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    const client = await findClientOr404(req.params.id, req);

    const registered = await events.countDocuments(withOrg({ attendees: client._id }, req));
    if (registered > 0) {
      throw conflict("Client is signed up for events and can't be deleted.");
    }

    await clients.deleteOne(withOrg({ _id: client._id }, req));
    res.json({ message: 'Client deleted successfully', _id: client._id });
  })
);

module.exports = router;
