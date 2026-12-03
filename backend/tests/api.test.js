// Integration tests against an in-memory MongoDB (mongodb-memory-server).
// The first run downloads a MongoDB binary (~100 MB) to ~/.cache/mongodb-binaries.
const { ORG_A, ORG_B, auth, startDb, stopDb, clearDb } = require('./helpers');
const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../app');
const { clients, events, users, services } = require('../models/models');

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const newClient = (orgId, extra = {}) =>
  clients.create({
    orgId,
    firstName: 'Ann',
    lastName: 'Lee',
    phoneNumber: { primary: '7135550100' },
    address: { city: 'Houston', zip: '77002' },
    ...extra
  });
const newEvent = (orgId, extra = {}) =>
  events.create({ orgId, name: 'Fair', date: new Date(), ...extra });

describe('login', () => {
  beforeEach(async () => {
    await users.create({ username: 'admin', role: 'editor', org: ORG_A, password: await bcrypt.hash('admin', 4) });
  });

  test('valid credentials return a token carrying role and orgId', async () => {
    const res = await request(app).post('/users/login').send({ username: 'admin', password: 'admin' });
    expect(res.status).toBe(200);
    const payload = JSON.parse(Buffer.from(res.body.token.split('.')[1], 'base64').toString());
    expect(payload).toMatchObject({ role: 'editor', orgId: ORG_A });
  });

  test('bad username and bad password give the identical response', async () => {
    const badUser = await request(app).post('/users/login').send({ username: 'nobody', password: 'admin' });
    const badPass = await request(app).post('/users/login').send({ username: 'admin', password: 'wrong' });
    expect(badUser.status).toBe(401);
    expect(badPass.status).toBe(401);
    expect(badUser.body).toEqual({ error: 'Invalid username or password' });
    expect(badPass.body).toEqual(badUser.body);
  });
});

describe('roles (S1)', () => {
  test('viewer gets 403, editor succeeds on the same mutation', async () => {
    const body = { firstName: 'A', lastName: 'B', phoneNumber: { primary: '7135550101' }, address: { city: 'Houston' } };
    const viewer = await request(app).post('/clients').set(auth({ role: 'viewer' })).send(body);
    expect(viewer.status).toBe(403);
    const editor = await request(app).post('/clients').set(auth({ role: 'editor' })).send(body);
    expect(editor.status).toBe(201);
    expect(editor.body.orgId).toBe(ORG_A);
  });

  test('orgId in the request body is ignored', async () => {
    const res = await request(app)
      .post('/clients')
      .set(auth())
      .send({ orgId: ORG_B, firstName: 'A', lastName: 'B', phoneNumber: { primary: '7135550101' }, address: { city: 'Houston' } });
    expect(res.body.orgId).toBe(ORG_A);
  });
});

describe('organization isolation (S1)', () => {
  test('cannot read, list, update or delete another org\'s client', async () => {
    const other = await newClient(ORG_B);
    expect((await request(app).get(`/clients/id/${other._id}`).set(auth())).status).toBe(404);
    expect((await request(app).get('/clients').set(auth())).body).toHaveLength(0);
    expect((await request(app).put(`/clients/update/${other._id}`).set(auth()).send({ firstName: 'Hacked' })).status).toBe(404);
    expect((await request(app).delete(`/clients/${other._id}`).set(auth())).status).toBe(404);
    expect((await clients.findById(other._id)).firstName).toBe('Ann');
  });

  test('cannot read another org\'s event or service', async () => {
    const e = await newEvent(ORG_B);
    const s = await services.create({ orgId: ORG_B, name: 'S' });
    expect((await request(app).get(`/events/id/${e._id}`).set(auth())).status).toBe(404);
    expect((await request(app).get(`/services/id/${s._id}`).set(auth())).status).toBe(404);
  });

  test('dashboard data only counts own org', async () => {
    await newClient(ORG_A);
    await newClient(ORG_B, { address: { city: 'X', zip: '99999' } });
    const res = await request(app).get('/clients/byzip').set(auth());
    expect(res.body).toEqual([{ _id: '77002', count: 1 }]);
  });
});

describe('event registration (B1)', () => {
  test('registering twice creates exactly one attendee record', async () => {
    const c = await newClient(ORG_A);
    const e = await newEvent(ORG_A);
    const url = `/events/register?event=${e._id}&client=${c._id}`;
    const first = await request(app).put(url).set(auth());
    const second = await request(app).put(url).set(auth());
    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body).toEqual({ message: 'Already registered' });
    expect((await events.findById(e._id)).attendees).toHaveLength(1);
  });

  test('deregistering someone never registered returns Not registered', async () => {
    const c = await newClient(ORG_A);
    const e = await newEvent(ORG_A);
    const res = await request(app).put(`/events/deregister?event=${e._id}&client=${c._id}`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Not registered' });
  });

  test('client from org A cannot be registered for an event in org B', async () => {
    const c = await newClient(ORG_A);
    const e = await newEvent(ORG_B);
    const res = await request(app).put(`/events/register?event=${e._id}&client=${c._id}`).set(auth());
    expect(res.status).toBe(404);
    expect((await events.findById(e._id)).attendees).toHaveLength(0);
  });
});

describe('error shape (B2)', () => {
  test('validation error -> 400 { error }', async () => {
    const res = await request(app).post('/clients').set(auth()).send({ firstName: 'Only' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body)).toEqual(['error']);
  });

  test('not found -> 404 { error }', async () => {
    const res = await request(app).get('/clients/id/000000000000000000000000').set(auth());
    expect(res.status).toBe(404);
    expect(Object.keys(res.body)).toEqual(['error']);
  });

  test('unexpected error -> 500 with no stack trace or Mongo details', async () => {
    const spy = jest.spyOn(clients, 'find').mockImplementation(() => {
      throw new Error('MongoServerError: secret internal detail');
    });
    const res = await request(app).get('/clients').set(auth());
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'An unexpected error occurred' });
  });
});
