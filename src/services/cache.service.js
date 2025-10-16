const { Redis } = require('@upstash/redis');
const config = require('../config/environment');
const logger = require('../utils/logger');

class CacheService {
  constructor() {
    this.redis = new Redis({
      url: config.upstash.url,
      token: config.upstash.token
    });
  }

  async get(key) {
    try {
      return await this.redis.get(key);
    } catch (error) {
      logger.error('Cache get error', error);
      return null;
    }
  }

  async set(key, value, expirySeconds = 3600) {
    try {
      await this.redis.set(key, value, { ex: expirySeconds });
    } catch (error) {
      logger.error('Cache set error', error);
    }
  }

  async del(key) {
    try {
      await this.redis.del(key);
    } catch (error) {
      logger.error('Cache delete error', error);
    }
  }

  async cacheSearchResults(keyword, results) {
    const key = `search:${keyword}`;
    await this.set(key, JSON.stringify(results), 86400); // 24 hours
  }

  async getCachedSearchResults(keyword) {
    const key = `search:${keyword}`;
    const cached = await this.get(key);
    return cached ? JSON.parse(cached) : null;
  }
}

module.exports = new CacheService();