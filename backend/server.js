const http = require('http');
const mongoose = require('mongoose');
const app = require('./src/app'); // Import configured express app
const { connectDB } = require('./src/config/db'); // DB connection function
const config = require('./src/config'); // Import configuration


const PORT = config.port;

// Create HTTP server instance
const server = http.createServer(app);

// Connect to DB and start the server
(async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Server failed to start:', err);
    process.exit(1);
  }
})();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down...');
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  server.close(() => process.exit(1));
});
