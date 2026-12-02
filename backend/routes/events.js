// API endpoints for the "events" collection (including registration - B1)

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
const { events, clients, services } = require('../models/models');

async function findEventOr404(id, req) {
  if (!isValidId(id)) throw notFound('Event not found');
  const event = await events.findOne(withOrg({ _id: id }, req));
  if (!event) throw notFound('Event not found');
  return event;
}

async function findClientOr404(id, req) {
  if (!isValidId(id)) throw notFound('Client not found');
  const client = await clients.findOne(withOrg({ _id: id }, req));
  if (!client) throw notFound('Client not found');
  return client;
}

// Services attached to an event must belong to the same org
async function assertServicesInOrg(serviceIds, req) {
  if (!Array.isArray(serviceIds) || serviceIds.length === 0) return;
  if (!serviceIds.every((id) => isValidId(String(id)))) throw badRequest('Invalid service id');
  const count = await services.countDocuments(withOrg({ _id: { $in: serviceIds } }, req));
  if (count !== new Set(serviceIds.map(String)).size) {
    throw badRequest('One or more services do not exist');
  }
}

// GET all events for org (newest first)
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await events.find(withOrg({}, req)).sort({ date: -1 }));
  })
);

// GET event attendance for the past two months (dashboard)
router.get(
  '/attendance',
  requireAuth,
  asyncHandler(async (req, res) => {
    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
    const data = await events
      .find(withOrg({ date: { $gte: twoMonthsAgo, $lte: new Date() } }, req))
      .sort({ date: 1 });
    res.json(data);
  })
);

// GET search. Ex: '...?name=Food&searchBy=name' or '...?eventDate=2026-12-01&searchBy=date'
router.get(
  '/search',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = {};
    switch (req.query.searchBy) {
      case 'name':
        filter.name = { $regex: escapeRegex(req.query.name || ''), $options: 'i' };
        break;
      case 'date': {
        const start = new Date(req.query.eventDate);
        if (!req.query.eventDate || isNaN(start)) throw badRequest('eventDate must be YYYY-MM-DD');
        const end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 1);
        filter.date = { $gte: start, $lt: end };
        break;
      }
      default:
        throw badRequest('searchBy must be "name" or "date"');
    }
    res.json(await events.find(withOrg(filter, req)).sort({ date: -1 }));
  })
);

// GET single event by ID
router.get(
  '/id/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await findEventOr404(req.params.id, req));
  })
);

// GET events a client is signed up for
router.get(
  '/client/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const client = await findClientOr404(req.params.id, req);
    res.json(await events.find(withOrg({ attendees: client._id }, req)).sort({ date: -1 }));
  })
);

// GET events a client is NOT signed up for
router.get(
  '/client/:id/not-registered',
  requireAuth,
  asyncHandler(async (req, res) => {
    const client = await findClientOr404(req.params.id, req);
    res.json(
      await events.find(withOrg({ attendees: { $ne: client._id } }, req)).sort({ date: -1 })
    );
  })
);

// GET attendee (client) details for an event
router.get(
  '/attendees/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const event = await findEventOr404(req.params.id, req);
    res.json(await clients.find(withOrg({ _id: { $in: event.attendees } }, req)));
  })
);

// GET all events that use a given service
router.get(
  '/service/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!isValidId(req.params.id)) throw notFound('Service not found');
    const data = await events
      .find(withOrg({ services: req.params.id }, req))
      .select({ _id: 1, name: 1, date: 1, address: 1 })
      .sort({ date: -1 })
      .lean();
    res.json(data);
  })
);

// POST new event
router.post(
  '/',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    const body = stripProtected(req.body); // attendees only change through /register
    await assertServicesInOrg(body.services, req);
    const created = await events.create(withOrg(body, req));
    res.status(201).json(created);
  })
);

// PUT update event
router.put(
  '/update/:id',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    if (!isValidId(req.params.id)) throw notFound('Event not found');
    const body = stripProtected(req.body);
    await assertServicesInOrg(body.services, req);
    const updated = await events.findOneAndUpdate(withOrg({ _id: req.params.id }, req), body, {
      new: true,
      runValidators: true
    });
    if (!updated) throw notFound('Event not found');
    res.json(updated);
  })
);

// Shared validation for register / deregister: both records must exist in the caller's org
async function loadRegistrationTargets(req) {
  const eventId = String(req.query.event || req.body?.eventId || '');
  const clientId = String(req.query.client || req.body?.clientId || '');
  const event = await findEventOr404(eventId, req);
  const client = await findClientOr404(clientId, req);
  return { event, client };
}

// PUT register a client for an event (B1)
//   201 { message, eventId, clientId }   first registration
//   200 { message: 'Already registered' } no duplicate is created
//   404 client or event missing / in another org
router.put(
  '/register',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    const { event, client } = await loadRegistrationTargets(req);

    // Atomic: only matches if the client isn't already in the list, so two
    // concurrent requests can never produce a duplicate attendee.
    const result = await events.updateOne(
  withOrg({ _id: event._id, attendees: { $ne: client._id } }, req),
  { $addToSet: { attendees: client._id } }
);

    if (result.modifiedCount === 0) {
      return res.status(200).json({ message: 'Already registered' });
    }
    res.status(201).json({
      message: 'Client registered',
      eventId: event._id,
      clientId: client._id
    });
  })
);

// PUT deregister a client from an event (B1)
//   200 { message, eventId, clientId }  removed
//   200 { message: 'Not registered' }   nothing to remove, not an error
router.put(
  '/deregister',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    const { event, client } = await loadRegistrationTargets(req);

    const result = await events.updateOne(withOrg({ _id: event._id, attendees: client._id }, req), {
      $pull: { attendees: client._id }
    });

    if (result.modifiedCount === 0) {
      return res.status(200).json({ message: 'Not registered' });
    }
    res.status(200).json({
      message: 'Client deregistered',
      eventId: event._id,
      clientId: client._id
    });
  })
);

// DELETE event - only if nobody is registered
router.delete(
  '/:id',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    const event = await findEventOr404(req.params.id, req);
    if (event.attendees.length > 0) {
      throw conflict("Event has attendees and can't be deleted.");
    }
    await events.deleteOne(withOrg({ _id: event._id }, req));
    res.json({ message: 'Event deleted successfully', _id: event._id });
  })
);

module.exports = router;
