require('dotenv').config();
const app = require('./app');
const { init } = require('./db');

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    await init();
    const server = app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });

    process.on('SIGINT', () => {
      console.log('Shutting down...');
      server.close(() => process.exit(0));
    });
  } catch (err) {
    console.error('Failed to start', err);
    process.exit(1);
  }
}

start();
