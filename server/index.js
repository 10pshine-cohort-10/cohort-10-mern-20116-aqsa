require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const taskRoutes = require('./routes/taskRoutes');
const logger = require('./utils/logger.js');

const app = express();

app.use(express.json());
app.use(cors());

// Request logging (skip noise during test runs)
app.use((req, res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    logger.info({ method: req.method, url: req.originalUrl }, 'Incoming request');
  }
  next();
});

app.use('/api/tasks', taskRoutes);

// Centralized Error Handler
app.use((err, req, res, next) => {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  if (process.env.NODE_ENV !== 'test') {
    logger.error({ err, statusCode, path: req.originalUrl }, 'Request failed');
  }

  res.status(statusCode).json({ message });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (require.main === module) {
  mongoose
    .connect(MONGO_URI)
    .then(() => {
      logger.info('MongoDB Connected Successfully!');
      app.listen(PORT, () => {
        logger.info(`Server is running on port ${PORT}`);
      });
    })
    .catch((err) => {
      logger.error({ err }, 'Database connection failed:');
    });
}

module.exports = app;