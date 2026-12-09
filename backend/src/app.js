const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const env = require('./config/env');
const linkRoutes = require('./routes/linkRoutes');
const tagRoutes = require('./routes/tagRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: env.CLIENT_ORIGIN }));     // only our frontend may call the API from a browser
app.use(express.json({ limit: '100kb' }));        // parse JSON bodies, with a size limit

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});
app.use('/api/links', linkRoutes);
app.use('/api/tags', tagRoutes);

app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use(errorHandler); // must be last

module.exports = app;
