const redis = require('redis');
const config = require('../config');

class CacheService {
  constructor() {
    this.client = null;
    this.isConnected = false;
  }

  async connect() {
    // Skip Redis connection if no Redis URL is provided or if disabled
    if (!config.redisUrl || config.redisUrl.includes('localhost') || config.redisUrl.includes('127.0.0.1')) {
      console.log('📝 Redis disabled - using MongoDB Atlas only (no local Redis required)');
      this.isConnected = false;
      return;
    }

    try {
      this.client = redis.createClient({
        url: config.redisUrl,
        retry_strategy: (options) => {
          if (options.error && options.error.code === 'ECONNREFUSED') {
            console.warn('Redis connection refused - continuing without cache');
            return new Error('Redis connection refused');
          }
          if (options.total_retry_time > 1000 * 60 * 60) {
            return new Error('Retry time exhausted');
          }
          if (options.attempt > 10) {
            return undefined;
          }
          return Math.min(options.attempt * 100, 3000);
        }
      });

      this.client.on('error', (err) => {
        // Suppress repetitive Redis errors
        if (!err.message.includes('ECONNREFUSED')) {
          console.warn('Redis Client Error:', err.message);
        }
        this.isConnected = false;
      });

      this.client.on('connect', () => {
        console.log('✅ Redis connected successfully');
        this.isConnected = true;
      });

      this.client.on('disconnect', () => {
        console.log('❌ Redis disconnected');
        this.isConnected = false;
      });

      await this.client.connect();
    } catch (error) {
      console.warn('Redis unavailable - continuing without cache:', error.message);
      this.isConnected = false;
    }
  }

  async get(key) {
    if (!this.isConnected || !this.client) {
      return null;
    }

    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Redis GET error:', error);
      return null;
    }
  }

  async set(key, value, ttlSeconds = 3600) {
    if (!this.isConnected || !this.client) {
      return false;
    }

    try {
      await this.client.setEx(key, ttlSeconds, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Redis SET error:', error);
      return false;
    }
  }

  async del(key) {
    if (!this.isConnected || !this.client) {
      return false;
    }

    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Redis DEL error:', error);
      return false;
    }
  }

  async exists(key) {
    if (!this.isConnected || !this.client) {
      return false;
    }

    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Redis EXISTS error:', error);
      return false;
    }
  }

  // Cache test data for quick access
  async cacheTest(testId, testData, ttl = 1800) { // 30 minutes
    const key = `test:${testId}`;
    return await this.set(key, testData, ttl);
  }

  async getCachedTest(testId) {
    const key = `test:${testId}`;
    return await this.get(key);
  }

  // Cache user session data
  async cacheUserSession(userId, sessionData, ttl = 86400) { // 24 hours
    const key = `session:${userId}`;
    return await this.set(key, sessionData, ttl);
  }

  async getUserSession(userId) {
    const key = `session:${userId}`;
    return await this.get(key);
  }

  // Cache test attempt data for auto-save
  async cacheTestAttempt(attemptId, attemptData, ttl = 7200) { // 2 hours
    const key = `attempt:${attemptId}`;
    return await this.set(key, attemptData, ttl);
  }

  async getCachedTestAttempt(attemptId) {
    const key = `attempt:${attemptId}`;
    return await this.get(key);
  }

  // Cache frequently accessed questions
  async cacheQuestions(subject, difficulty, questions, ttl = 3600) { // 1 hour
    const key = `questions:${subject}:${difficulty}`;
    return await this.set(key, questions, ttl);
  }

  async getCachedQuestions(subject, difficulty) {
    const key = `questions:${subject}:${difficulty}`;
    return await this.get(key);
  }

  // Invalidate cache patterns
  async invalidatePattern(pattern) {
    if (!this.isConnected || !this.client) {
      return false;
    }

    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(keys);
      }
      return true;
    } catch (error) {
      console.error('Redis INVALIDATE error:', error);
      return false;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.disconnect();
      this.isConnected = false;
    }
  }
}

// Create singleton instance
const cacheService = new CacheService();

module.exports = cacheService;
