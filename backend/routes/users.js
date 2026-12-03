// Login endpoint for the "users" collection
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const { users } = require('../models/models');
const { asyncHandler } = require('../utils/http');

// One message for every failure so the response doesn't reveal whether the username exists
const LOGIN_FAILED = 'Invalid username or password';

// A real hash of a random string - compared against when the user doesn't exist so a
// bad username takes about as long as a bad password (no timing hint either).
const DUMMY_HASH = bcrypt.hashSync(require('crypto').randomUUID(), 10);

// POST /users/login  { username, password }  ->  { token }
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return res.status(401).json({ error: LOGIN_FAILED });
    }

    // users are looked up within the organization this instance is configured for
    const user = await users.findOne({ username: username.trim(), org: process.env.ORG_ID });
    const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    if (!user || !isMatch) {
      return res.status(401).json({ error: LOGIN_FAILED });
    }

    const payload = {
      id: user._id.toString(),
      name: user.username,
      role: user.role,
      orgId: user.org.toString()
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '8h'
    });
    res.json({ token });
  })
);

module.exports = router;
