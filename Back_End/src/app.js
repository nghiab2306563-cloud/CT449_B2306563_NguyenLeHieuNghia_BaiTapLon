const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.locals.coverDirectory = require('./config/uploads').coverDirectory;
app.disable('x-powered-by');
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads/covers', (req, res, next) => {
  if (!/^\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i.test(req.path)) return next();
  express.static(req.app.locals.coverDirectory, {
    index: false, redirect: false, dotfiles: 'deny', maxAge: '1d',
    setHeaders: response => response.setHeader('X-Content-Type-Options', 'nosniff'),
  })(req, res, next);
});
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/books', require('./routes/catalog.routes')('books'));
app.use('/api/publishers', require('./routes/catalog.routes')('publishers'));
app.use('/api/loans', require('./routes/loan.routes'));
app.use('/api/statistics', require('./routes/statistics.routes'));
app.use('/api/profile', require('./routes/profile.routes'));
app.use('/api/readers', require('./routes/reader.routes'));
app.use('/api/rules', require('./routes/rules.routes'));

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'unavailable',
    database: connected ? 'connected' : 'disconnected',
  });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Khong tim thay duong dan API.' });
});

app.use(require('./middlewares/error.middleware'));

module.exports = app;
