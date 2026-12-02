#!/usr/bin/env node
// Database initialization and seed script (D1)
//
//   npm run db:init           create anything missing; never deletes data; safe to re-run
//   npm run db:reset          DELETE the demo orgs' clients/events/services/users, then re-seed
//
// What it guarantees after running:
//   - org document whose _id = ORG_ID
//   - viewer account  (SEED_VIEWER_USERNAME / SEED_VIEWER_PASSWORD, default user/user)
//   - editor account  (SEED_EDITOR_USERNAME / SEED_EDITOR_PASSWORD, default admin/admin)
//   - 18 clients, 15 services, 16 events with registrations for ORG_ID
//   - a second "isolation test" org with its own client/event/service (+ other_admin login)
//   - indexes from models.js (incl. unique username per org)
//   - legacy template docs (orgs/org fields) migrated to orgId; plaintext passwords hashed
//
// Every seeded record gets a deterministic _id (hash of ORG_ID + a key), so re-running
// upserts the same records instead of creating duplicates.

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { checkConfig } = require('../config');
const { orgs, users, clients, events, services } = require('../models/models');

const RESET = process.argv.includes('--reset');
const SALT_ROUNDS = 10;

// ---------------------------------------------------------------- helpers
const log = (msg = '') => console.log(msg);
const fail = (msg) => {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
};

// deterministic ObjectId from a seed key, unique per organization
const seedId = (orgId, key) =>
  new mongoose.Types.ObjectId(
    crypto.createHash('md5').update(`${orgId}:${key}`).digest('hex').slice(0, 24)
  );

// date N days from today, at 00:00 UTC (matches how the date inputs store event dates)
const daysFromToday = (n) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
};

const isBcryptHash = (s) => typeof s === 'string' && /^\$2[aby]\$\d{2}\$.{53}$/.test(s);

// Insert docs that don't exist yet; leave existing ones untouched. Returns # created.
async function upsertMany(Model, docs) {
  if (!docs.length) return 0;
  const now = new Date();
  for (const d of docs) {
    const err = new Model(d).validateSync();
    if (err) throw new Error(`Invalid seed ${Model.modelName}: ${err.message}`);
  }
  const res = await Model.bulkWrite(
    docs.map(({ _id, ...rest }) => ({
      // _id comes from the filter on insert; existing records are left untouched
      updateOne: { filter: { _id }, update: { $setOnInsert: { ...rest, createdAt: now, updatedAt: now } }, upsert: true, timestamps: false }
    })),
    { timestamps: false }
  );
  return res.upsertedCount;
}

// Create the user if missing; make sure role and password match the configured values.
async function ensureUser(orgId, username, password, role) {
  const existing = await users.findOne({ username, org: orgId });
  if (!existing) {
    await users.create({
      username,
      role,
      org: orgId,
      password: await bcrypt.hash(password, SALT_ROUNDS)
    });
    return 'created';
  }
  const updates = {};
  if (existing.role !== role) updates.role = role;
  const passwordOk =
    isBcryptHash(existing.password) && (await bcrypt.compare(password, existing.password));
  if (!passwordOk) updates.password = await bcrypt.hash(password, SALT_ROUNDS);
  if (Object.keys(updates).length) {
    await users.updateOne({ _id: existing._id }, { $set: updates });
    return `updated (${Object.keys(updates).join(', ')})`;
  }
  return 'already OK';
}

// ---------------------------------------------------------------- seed data
const FIRST = ['Maria', 'James', 'Linh', 'Carlos', 'Aisha', 'Robert', 'Sofia', 'Daniel', 'Priya',
  'Marcus', 'Elena', 'Kevin', 'Fatima', 'Luis', 'Grace', 'Omar', 'Hannah', 'Tyrone'];
const LAST = ['Garcia', 'Smith', 'Nguyen', 'Hernandez', 'Khan', 'Johnson', 'Lopez', 'Williams',
  'Patel', 'Brown', 'Martinez', 'Davis', 'Ali', 'Rodriguez', 'Kim', 'Hassan', 'Miller', 'Jackson'];
const ZIPS = ['77002', '77004', '77021', '77033', '77036', '77081'];
const CITIES = ['Houston', 'Houston', 'Houston', 'Bellaire', 'Pasadena', 'Houston'];

const SERVICE_DEFS = [
  ['Family Support', 'Case management and referrals for families'],
  ['Adult Education', 'GED preparation and literacy classes'],
  ['Youth Services Program', 'After-school tutoring and mentoring'],
  ['Early Childhood Education', 'School-readiness activities for ages 0-5'],
  ['Food Pantry', 'Weekly groceries and fresh produce'],
  ['Blood Pressure Screening', 'Free blood pressure checks with a nurse'],
  ['Diabetes Education', 'Managing blood sugar, diet and medication'],
  ['Vaccination Clinic', 'Flu and routine adult vaccines'],
  ['Mental Health Counseling', 'Short-term counseling and referrals'],
  ['Health Insurance Enrollment', 'Help applying for Medicaid, CHIP and ACA plans'],
  ['Prenatal Care Navigation', 'Connecting expecting parents with prenatal care'],
  ['Housing Assistance', 'Rental assistance applications and tenant rights'],
  ['Job Readiness Workshop', 'Resume writing and interview practice'],
  ['Senior Wellness', 'Exercise and social activities for older adults'],
  ['Dental Screening', 'Basic dental checks and hygiene kits']
];

const EVENT_DEFS = [
  // [name, days from today, service indexes]
  ['Community Health Fair', -55, [5, 6, 7]],
  ['Back-to-School Vaccine Drive', -48, [7]],
  ['Food Distribution - East End', -41, [4]],
  ['Diabetes Prevention Workshop', -34, [6]],
  ['Medicaid Enrollment Day', -27, [9]],
  ['Senior Wellness Morning', -20, [13]],
  ['Family Resource Night', -14, [0, 2]],
  ['Mental Health First Aid', -9, [8]],
  ['Food Distribution - Southwest', -5, [4]],
  ['Job Readiness Bootcamp', -2, [12]],
  ['Winter Flu Shot Clinic', 4, [7]],
  ['Prenatal Care Info Session', 9, [10]],
  ['Housing Rights Workshop', 15, [11]],
  ['Dental Screening Day', 22, [14]],
  ['GED Orientation', 30, [1]],
  ['Early Childhood Play Group', 37, [3]]
];

// which clients (by index) attend which past events (by index)
const REGISTRATIONS = {
  0: [0, 1, 2, 3, 4, 5],
  1: [1, 6, 7],
  2: [2, 3, 8, 9, 10],
  3: [4, 11],
  4: [5, 12, 13, 14],
  5: [15, 16],
  6: [0, 6, 17],
  7: [8],
  8: [9, 10, 11, 12],
  9: [13],
  10: [14, 15] // upcoming event with registrations
};

function buildOrgData(orgId) {
  const svc = SERVICE_DEFS.map(([name, description], i) => ({
    _id: seedId(orgId, `service-${i}`),
    orgId,
    name,
    description,
    status: i === 14 ? 'Inactive' : 'Active'
  }));

  const cli = FIRST.map((first, i) => ({
    _id: seedId(orgId, `client-${i}`),
    orgId,
    firstName: first,
    lastName: LAST[i],
    email: `${first}.${LAST[i]}@example.com`.toLowerCase(),
    phoneNumber: { primary: `71355501${String(i).padStart(2, '0')}` },
    address: {
      line1: `${100 + i * 7} Main St`,
      city: CITIES[i % CITIES.length],
      county: 'Harris',
      zip: ZIPS[i % ZIPS.length]
    }
  }));

  const evt = EVENT_DEFS.map(([name, offset, svcIdx], i) => ({
    _id: seedId(orgId, `event-${i}`),
    orgId,
    name,
    date: daysFromToday(offset),
    description: `${name} hosted by community health workers.`,
    services: svcIdx.map((s) => svc[s]._id),
    address: { line1: `${2000 + i * 11} Community Center Dr`, city: 'Houston', county: 'Harris', zip: ZIPS[i % ZIPS.length] },
    attendees: (REGISTRATIONS[i] || []).map((c) => cli[c]._id)
  }));

  return { svc, cli, evt };
}

function buildIsolationOrgData(orgId) {
  const svc = [{ _id: seedId(orgId, 'service-0'), orgId, name: 'Other Org Service', description: 'Belongs to the isolation test org', status: 'Active' }];
  const cli = [{
    _id: seedId(orgId, 'client-0'), orgId, firstName: 'Isolated', lastName: 'Client',
    email: 'isolated.client@example.com', phoneNumber: { primary: '2815550100' },
    address: { line1: '1 Elsewhere Rd', city: 'Austin', zip: '73301' }
  }];
  const evt = [{
    _id: seedId(orgId, 'event-0'), orgId, name: 'Other Org Event', date: daysFromToday(10),
    services: [svc[0]._id], address: { line1: '1 Elsewhere Rd', city: 'Austin' }, attendees: [cli[0]._id]
  }];
  return { svc, cli, evt };
}

// ---------------------------------------------------------------- migration of template data
async function migrateLegacy() {
  const out = {};
  // clients used `orgs: [ObjectId]`
  out.clients = (await clients.collection.updateMany(
    { orgId: { $exists: false }, 'orgs.0': { $exists: true } },
    [{ $set: { orgId: { $arrayElemAt: ['$orgs', 0] } } }]
  )).modifiedCount;
  // events / services used `org` (sometimes stored as an array)
  const orgToOrgId = [{ $set: { orgId: { $cond: [{ $isArray: '$org' }, { $arrayElemAt: ['$org', 0] }, '$org'] } } }];
  out.events = (await events.collection.updateMany({ orgId: { $exists: false }, org: { $exists: true } }, orgToOrgId)).modifiedCount;
  out.services = (await services.collection.updateMany({ orgId: { $exists: false }, org: { $exists: true } }, orgToOrgId)).modifiedCount;

  // never leave a plaintext password in the users collection
  let hashed = 0;
  for (const u of await users.collection.find({}, { projection: { password: 1 } }).toArray()) {
    if (u.password && !isBcryptHash(u.password)) {
      await users.collection.updateOne({ _id: u._id }, { $set: { password: await bcrypt.hash(String(u.password), SALT_ROUNDS) } });
      hashed++;
    }
  }
  out.hashedPasswords = hashed;
  return out;
}

// ---------------------------------------------------------------- main
async function main() {
  log('Data Platform - database initialization');
  log(RESET ? 'Mode: RESET (demo org data will be deleted and re-seeded)\n' : 'Mode: init (non-destructive)\n');

  // 1. configuration check
  const problems = checkConfig(['MONGO_URL', 'ORG_ID', 'SEED_VIEWER_USERNAME', 'SEED_VIEWER_PASSWORD', 'SEED_EDITOR_USERNAME', 'SEED_EDITOR_PASSWORD']);
  if (process.env.SEED_VIEWER_USERNAME && process.env.SEED_VIEWER_USERNAME === process.env.SEED_EDITOR_USERNAME) {
    problems.push('SEED_VIEWER_USERNAME and SEED_EDITOR_USERNAME must be different');
  }
  if (problems.length) fail(`Configuration problems in backend/.env:\n  - ${problems.join('\n  - ')}`);

  const orgId = new mongoose.Types.ObjectId(process.env.ORG_ID);
  const otherOrgId = seedId(orgId, 'isolation-test-org');
  const orgName = process.env.ORG_NAME || 'Community Health Center';

  // Demo seed safety guard
  if (process.env.NODE_ENV === "production" || !/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/[a-zA-Z0-9_-]+$/.test(process.env.MONGO_URL)) {
    fail("Demo initialization is restricted to local, non-production databases.");
  }

  // 2. connect
  mongoose.set('strictQuery', false);
  try {
    await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 10000, autoIndex: false });
  } catch (err) {
    fail(`Could not connect to MongoDB (check MONGO_URL): ${err.message}`);
  }
  log(`Connected to database "${mongoose.connection.name}"`);

  // 3. optional reset - only touches the two demo orgs
  if (RESET) {
    const scope = { orgId: { $in: [orgId, otherOrgId] } };
    const removed = {
      clients: (await clients.deleteMany(scope)).deletedCount,
      events: (await events.deleteMany(scope)).deletedCount,
      services: (await services.deleteMany(scope)).deletedCount,
      users: (await users.deleteMany({ org: { $in: [orgId, otherOrgId] } })).deletedCount
    };
    log(`Reset: removed ${JSON.stringify(removed)}`);
  }

  // 4. migrate template-era documents
  const migrated = await migrateLegacy();

  // 5. indexes (createIndexes only adds; it never drops anything)
  for (const Model of [users, clients, events, services]) {
    try {
      await Model.createIndexes();
    } catch (err) {
      fail(`Could not create indexes on ${Model.collection.name}: ${err.message}\n  (duplicate usernames within one org must be fixed by hand first)`);
    }
  }

  // 6. organizations
  const orgResult = await orgs.updateOne({ _id: orgId }, { $setOnInsert: { name: orgName } }, { upsert: true });
  await orgs.updateOne({ _id: otherOrgId }, { $setOnInsert: { name: 'Isolation Test Org' } }, { upsert: true });

  // 7. accounts
  const viewer = await ensureUser(orgId, process.env.SEED_VIEWER_USERNAME, process.env.SEED_VIEWER_PASSWORD, 'viewer');
  const editor = await ensureUser(orgId, process.env.SEED_EDITOR_USERNAME, process.env.SEED_EDITOR_PASSWORD, 'editor');
  await ensureUser(otherOrgId, 'other_admin', 'other_admin', 'editor');

  // 8. sample records
  const main = buildOrgData(orgId);
  const other = buildIsolationOrgData(otherOrgId);
  const created = {
    services: await upsertMany(services, [...main.svc, ...other.svc]),
    clients: await upsertMany(clients, [...main.cli, ...other.cli]),
    events: await upsertMany(events, [...main.evt, ...other.evt])
  };

  // 9. summary
  const counts = {
    clients: await clients.countDocuments({ orgId }),
    events: await events.countDocuments({ orgId }),
    services: await services.countDocuments({ orgId }),
    registrations: (await events.aggregate([{ $match: { orgId } }, { $project: { n: { $size: { $ifNull: ['$attendees', []] } } } }, { $group: { _id: null, n: { $sum: '$n' } } }]))[0]?.n || 0
  };

  log('\n─── Summary ───────────────────────────────────────────');
  log(`Organization   ${orgName} (${orgId}) ${orgResult.upsertedCount ? 'created' : 'already existed'}`);
  log(`Viewer login   ${process.env.SEED_VIEWER_USERNAME} / (SEED_VIEWER_PASSWORD)  -> ${viewer}`);
  log(`Editor login   ${process.env.SEED_EDITOR_USERNAME} / (SEED_EDITOR_PASSWORD)  -> ${editor}`);
  log(`Newly created  ${created.clients} clients, ${created.services} services, ${created.events} events`);
  log(`In ORG_ID now  ${counts.clients} clients, ${counts.services} services, ${counts.events} events, ${counts.registrations} registrations`);
  if (Object.values(migrated).some(Boolean)) log(`Migrated       ${JSON.stringify(migrated)}`);
  log('\nIsolation test org (must NOT be visible when logged into ORG_ID):');
  log(`  org     ${otherOrgId}   (login other_admin / other_admin when a server runs with this ORG_ID)`);
  log(`  client  ${other.cli[0]._id}   ->  GET /clients/id/${other.cli[0]._id} should return 404`);
  log(`  event   ${other.evt[0]._id}   ->  GET /events/id/${other.evt[0]._id} should return 404`);
  log(`  service ${other.svc[0]._id}`);
  log('\n✔ Database ready.');
}

main()
  .then(() => mongoose.disconnect())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error(`\n✖ Initialization failed: ${err.message}`);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
