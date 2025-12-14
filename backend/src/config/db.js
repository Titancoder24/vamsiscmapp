const mongoose = require("mongoose");
const config = require("./index");

const connectDB = async () => {
  try {
    const mongoUri = config.mongoUri;
    
    if (!mongoUri) {
      throw new Error("MongoDB URI is not defined. Please check your environment configuration.");
    }
    
    // Mask password in connection string for logging
    const maskedUri = mongoUri.replace(/:[^:@]+@/, ':****@');
    const envType = config.nodeEnv === 'production' ? 'PRODUCTION' : 'DEVELOPMENT';
    
    console.log(`🔗 Connecting to MongoDB (${envType})...`);
    console.log(`   URI: ${maskedUri}`);
    
      await mongoose.connect(mongoUri, {
        // Optimized connection options for high concurrency (1000+ users) - Mongoose 8.x compatible
        maxPoolSize: 50, // Increased for high concurrency
        minPoolSize: 5, // Maintain minimum connections
        maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
        serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
        socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
        // bufferMaxEntries: 0, // REMOVED - This option is deprecated in Mongoose 8.x
        bufferCommands: false, // Disable mongoose buffering
        heartbeatFrequencyMS: 10000, // Check connection health every 10 seconds
      });
    
    console.log(`✅ MongoDB connected successfully (${config.nodeEnv === 'production' ? 'PRODUCTION' : 'DEVELOPMENT'} environment)`);
  } catch (error) {
    console.error("❌ DB connection failed:", error.message);
    
    // Provide helpful error messages
    if (error.message.includes('ECONNREFUSED')) {
      console.error("💡 Make sure MongoDB is running on your system:");
      console.error("   - Install MongoDB: https://docs.mongodb.com/manual/installation/");
      console.error("   - Start MongoDB service: mongod");
      console.error("   - Or use MongoDB Atlas (cloud): https://www.mongodb.com/atlas");
    }
    
    process.exit(1);
  }

  // Optional: Listen to ongoing MongoDB events
  // mongoose.connection.on("connected", () => {
  //   logger.info("MongoDB connection open (event)");
  // });

  // mongoose.connection.on("disconnected", () => {
  //   logger.warn("MongoDB disconnected");
  // });

  // mongoose.connection.on("error", (err) => {
  //   logger.error("MongoDB error event: " + err.message);
  // });
};

module.exports = { connectDB };
