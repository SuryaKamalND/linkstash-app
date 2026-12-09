const mongoose = require('mongoose');
const env = require('./config/env');
const app = require('./app');

async function main() {
  await mongoose.connect(env.MONGO_URI);
  console.log('MongoDB connected');
  await mongoose.model('Link').syncIndexes(); // make sure the unique + filter indexes exist

  app.listen(env.PORT, () => {
    console.log(`LinkStash API listening on http://localhost:${env.PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
