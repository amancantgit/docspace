const config = require('./config');
const app = require('./app');
const { connectDatabase } = require('./config/database');

(async () => {
  if (!config.jwtSecret) throw new Error('JWT_SECRET is not set');
  await connectDatabase(config.mongoUri);
  console.log('MongoDB connected');
  // make sure indexes exist (unique share index is required for duplicate protection)
  await Promise.all(Object.values(require('mongoose').models).map((m) => m.init()));
  app.listen(config.port, () => console.log(`DocSpace API listening on http://localhost:${config.port}`));
})().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
