// API endpoints for the "services" collection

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
const { services, events } = require('../models/models');

async function findServiceOr404(id, req) {
  if (!isValidId(id)) throw notFound('Service not found');
  const service = await services.findOne(withOrg({ _id: id }, req));
  if (!service) throw notFound('Service not found');
  return service;
}

// GET all services for org (most recently updated first)
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await services.find(withOrg({}, req)).sort({ updatedAt: -1 }));
  })
);

// GET search. Ex: '...?searchBy=name&name=food'
router.get(
  '/search',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = {};
    switch (req.query.searchBy) {
      case 'name':
        filter.name = { $regex: escapeRegex(req.query.name || ''), $options: 'i' };
        break;
      case 'description':
        filter.description = { $regex: escapeRegex(req.query.description || ''), $options: 'i' };
        break;
      default:
        throw badRequest('searchBy must be "name" or "description"');
    }
    res.json(await services.find(withOrg(filter, req)).sort({ updatedAt: -1 }));
  })
);

// GET single service by ID
router.get(
  '/id/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await findServiceOr404(req.params.id, req));
  })
);

// POST new service
router.post(
  '/',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    const created = await services.create(withOrg(stripProtected(req.body), req));
    res.status(201).json(created);
  })
);

// PUT update service
router.put(
  '/update/:id',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    if (!isValidId(req.params.id)) throw notFound('Service not found');
    const updated = await services.findOneAndUpdate(
      withOrg({ _id: req.params.id }, req),
      stripProtected(req.body),
      { new: true, runValidators: true }
    );
    if (!updated) throw notFound('Service not found');
    res.json(updated);
  })
);

// DELETE service - only if no event uses it
router.delete(
  '/:id',
  requireAuth,
  requireRole('editor'),
  asyncHandler(async (req, res) => {
    const service = await findServiceOr404(req.params.id, req);
    const inUse = await events.countDocuments(withOrg({ services: service._id }, req));
    if (inUse > 0) {
      throw conflict('Service can not be deleted since it is being used by events.');
    }
    await services.deleteOne(withOrg({ _id: service._id }, req));
    res.json({ message: 'Service deleted successfully', _id: service._id });
  })
);

module.exports = router;
