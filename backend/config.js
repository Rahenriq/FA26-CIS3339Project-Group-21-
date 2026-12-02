// Loads backend/.env and checks that the configuration is usable.
// Used by server.js and scripts/db-init.js so both fail fast with a clear message.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');

function checkConfig(required) {
  const problems = [];
  for (const key of required) {
    if (!process.env[key] || !String(process.env[key]).trim()) {
      problems.push(`${key} is not set`);
    }
  }
  if (process.env.ORG_ID && !mongoose.Types.ObjectId.isValid(process.env.ORG_ID)) {
    problems.push('ORG_ID must be a 24-character hex MongoDB ObjectId');
  }
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 16) {
    problems.push('JWT_SECRET should be at least 16 characters');
  }
  return problems;
}

const SERVER_VARS = ['MONGO_URL', 'ORG_ID', 'JWT_SECRET', 'CORS_ORIGIN'];

module.exports = { checkConfig, SERVER_VARS };
