// Test helpers: an in-memory MongoDB (never the team's real database) and JWT factories.
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-123456';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.ORG_ID = new mongoose.Types.ObjectId().toString();

const ORG_A = process.env.ORG_ID;
const ORG_B = new mongoose.Types.ObjectId().toString();

function token({ role = 'editor', orgId = ORG_A, name = 'tester' } = {}) {
  return jwt.sign(
    { id: new mongoose.Types.ObjectId().toString(), name, role, orgId },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

const auth = (opts) => ({ Authorization: `Bearer ${token(opts)}` });

let mongod;
async function startDb() {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}
async function stopDb() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}
async function clearDb() {
  for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({});
}

module.exports = { ORG_A, ORG_B, token, auth, startDb, stopDb, clearDb };
