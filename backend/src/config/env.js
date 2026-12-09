// All configuration comes from environment variables (see .env.example).
require('dotenv').config({ quiet: true });

if (!process.env.MONGO_URI) {
  throw new Error('Missing required environment variable: MONGO_URI (see .env.example)');
}

module.exports = {
  PORT: Number(process.env.PORT || 4000),
  MONGO_URI: process.env.MONGO_URI,
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  MICROLINK_API_KEY: process.env.MICROLINK_API_KEY || '',
  PREVIEW_TIMEOUT_MS: Number(process.env.PREVIEW_TIMEOUT_MS || 8000),
};
