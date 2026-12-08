require('dotenv').config();

const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const mongoose = require('mongoose');
const morgan = require('morgan');
const connectDatabase = require('./config/database');
const errorHandler = require('./middleware/error-handler');
const taskRoutes = require('./routes/task.routes');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:4200')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  }),
);
app.use(morgan('dev'));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  return res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'unavailable',
    database: databaseConnected ? 'connected' : 'disconnected',
  });
});

app.use('/api/tasks', taskRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

app.use(errorHandler);

async function startServer() {
  try {
    await connectDatabase();

    const port = Number(process.env.PORT) || 5000;
    app.listen(port, () => {
      console.log(`Backend API listening on port ${port}.`);
    });
  } catch (error) {
    console.error(
      `Backend startup failed (${error.name || 'Error'}). Check MongoDB configuration and availability.`,
    );
    process.exitCode = 1;
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };