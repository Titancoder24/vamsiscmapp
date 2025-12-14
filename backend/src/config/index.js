require('dotenv').config();

const config = {
  // Database - Support separate MongoDB URIs for development and production
  mongoUri: process.env.MONGO_URI || (
    process.env.NODE_ENV === 'production' 
      ? process.env.MONGO_URI_PROD 
      : process.env.NODE_ENV === 'development' 
        ? process.env.MONGO_URI_DEV || 'mongodb://localhost:27017/upsc_admin_db'
        : process.env.MONGO_URI_PROD || process.env.MONGO_URI_DEV || 'mongodb://localhost:27017/upsc_admin_db'
  ),
  
  // Server
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // JWT - Ensure JWT_SECRET is available for development
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'development' ? 'dev_jwt_secret_change_in_production' : undefined),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  
  // Email
  email: {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
  },
  
  // Frontend URL - Single URL for both user and admin interfaces
  frontendUrl: process.env.FRONTEND_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:5173' : undefined),
  
  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  
  // Logging
  logLevel: process.env.LOG_LEVEL || 'debug',
};

// Log database connection info (without exposing credentials)
if (config.mongoUri) {
  const dbInfo = config.mongoUri.match(/mongodb\+srv:\/\/[^:]+:[^@]+@([^\/]+)\/([^?]+)/);
  if (dbInfo) {
    console.log(`📊 Database Configuration:
   Environment: ${config.nodeEnv}
   Cluster: ${dbInfo[1]}
   Database: ${dbInfo[2]}
   Using: ${process.env.NODE_ENV === 'production' ? 'Production MongoDB' : 'Development MongoDB'}`);
  } else {
    console.log(`📊 Database Configuration:
   Environment: ${config.nodeEnv}
   URI: ${config.mongoUri.replace(/:[^:@]+@/, ':****@')}
   Using: ${process.env.NODE_ENV === 'production' ? 'Production MongoDB' : 'Development MongoDB'}`);
  }
}

module.exports = config;
