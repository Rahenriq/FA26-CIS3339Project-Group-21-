// Entry point: checks config, connects to MongoDB, starts the HTTP server.

const mongoose = require('mongoose');
const { checkConfig, SERVER_VARS } = require('./config');
const app = require('./app');

const problems = checkConfig(SERVER_VARS);
if (problems.length) {
  console.error('Backend configuration error (see backend/.env):');
  problems.forEach((p) => console.error(`  - ${p}`));
  process.exit(1);
}

mongoose.set('strictQuery', false);

mongoose
  .connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 10000 })
  .then(() => console.log('Database connection Success!'))
  .catch((err) => console.error('Mongo Connection Error:', err.message));

// keep the server up if the DB drops; /health will report "disconnected"
mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  console.log(`CORS allowed origin(s): ${process.env.CORS_ORIGIN}`);
});
