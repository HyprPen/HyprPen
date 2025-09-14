const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth');
const protectedRoutes = require('./routes/protected');

const app = express();

app.use(helmet());
app.use(express.json());
app.use(cors({ origin: true }));
app.use(cookieParser());

// serve frontend demo statically from the project root's `shruti` folder
const path = require('path');
const staticPath = path.join(__dirname, '..', '..', 'shruti');
app.use(express.static(staticPath));

// health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/protected', protectedRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

module.exports = app;
