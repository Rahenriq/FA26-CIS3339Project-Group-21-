// This file contains the data models of the collections in the MongoDB database
//
// Tenant isolation: clients, events and services all carry a required `orgId`.
// Every route reads/writes them through utils/withOrg.js. (Older template data
// used `orgs` / `org` instead - `npm run db:init` migrates those documents.)

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const orgRef = {
  type: Schema.Types.ObjectId,
  ref: 'org',
  required: [true, 'orgId is required'],
  index: true
};

const addressSchema = {
  line1: { type: String, trim: true },
  line2: { type: String, trim: true },
  city: { type: String, trim: true },
  county: { type: String, trim: true },
  zip: { type: String, trim: true }
};

// collection for org
const orgDataSchema = new Schema(
  {
    _id: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true }
  },
  { collection: 'org' }
);

// collection for app users (passwords are bcrypt hashes - never plaintext)
const userDataSchema = new Schema(
  {
    username: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, required: true, enum: ['viewer', 'editor'] },
    org: { type: Schema.Types.ObjectId, ref: 'org', required: true }
  },
  { collection: 'users' }
);
// a username is unique within an organization
userDataSchema.index({ username: 1, org: 1 }, { unique: true });

// collection for clients
const clientDataSchema = new Schema(
  {
    orgId: orgRef,
    firstName: { type: String, required: [true, 'First name is required'], trim: true },
    middleName: { type: String, trim: true },
    lastName: { type: String, required: [true, 'Last name is required'], trim: true },
    email: {
      type: String,
      trim: true,
      match: [/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email is not valid']
    },
    phoneNumber: {
      primary: {
        type: String,
        required: [true, 'Primary phone number is required'],
        match: [/^\d{10}$/, 'Phone number must be exactly 10 digits']
      },
      alternate: { type: String }
    },
    address: {
      ...addressSchema,
      city: { type: String, required: [true, 'City is required'], trim: true }
    }
  },
  { collection: 'clients', timestamps: true }
);

// collection for events
const eventDataSchema = new Schema(
  {
    orgId: orgRef,
    name: { type: String, required: [true, 'Event name is required'], trim: true },
    services: [{ type: Schema.Types.ObjectId, ref: 'services' }],
    date: { type: Date, required: [true, 'Event date is required'] },
    address: addressSchema,
    description: { type: String },
    // registrations: one entry per client, kept unique with $addToSet
    attendees: [{ type: Schema.Types.ObjectId, ref: 'clients' }]
  },
  { collection: 'events', timestamps: true }
);
eventDataSchema.index({ orgId: 1, date: -1 });
eventDataSchema.index({ attendees: 1 });

// collection for services
const serviceDataSchema = new Schema(
  {
    orgId: orgRef,
    name: { type: String, required: [true, 'Service name is required'], trim: true },
    description: { type: String },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' }
  },
  { collection: 'services', timestamps: true }
);

// create models from mongoose schemas
const clients = mongoose.model('clients', clientDataSchema);
const users = mongoose.model('users', userDataSchema);
const orgs = mongoose.model('org', orgDataSchema);
const events = mongoose.model('events', eventDataSchema);
const services = mongoose.model('services', serviceDataSchema);

module.exports = { clients, orgs, events, users, services };
