// Express application setup. Exported without listening so tests can import it;
// server.js connects to MongoDB and starts listening.

const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const cors = require('cors');
require('./config'); // loads backend/.env

const { errorHandler, notFoundHandler } = require('./utils/errorHandler');

const app = express();

// CORS: only the configured frontend origin may call the API (S1).
// CORS_ORIGIN may hold one origin, or several separated by commas (e.g. local + deployed).
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins
  })
);

app.use(express.json({ limit: '100kb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Health check (B2) - public, used to confirm a deployment is up
app.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    db: connected ? 'connected' : 'disconnected'
  });
});

app.use('/clients', require('./routes/clients'));
app.use('/events', require('./routes/events'));
app.use('/org', require('./routes/org'));
app.use('/services', require('./routes/services'));
app.use('/users', require('./routes/users'));

// must come after every route
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
