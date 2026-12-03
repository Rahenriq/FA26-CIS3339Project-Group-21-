// Endpoint for the "org" collection. Public: the frontend shows the org name in the header
// before anyone logs in. The org is the one this instance is configured for (ORG_ID).
const express = require('express');
const router = express.Router();

const { orgs } = require('../models/models');
const { asyncHandler, notFound } = require('../utils/http');

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const org = await orgs.findById(process.env.ORG_ID);
    if (!org) throw notFound('Organization not found');
    res.json(org.name);
  })
);

module.exports = router;
