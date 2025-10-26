const { LRUCache } = require('../utils/lruCache');
const { ApiError } = require('../utils/errors');

function createRateLimiter({ limit = 60, windowMs = 60000, keyGenerator } = {}) {
  const cache = new LRUCache({ capacity: 2048, ttlMs: windowMs });
  const getKey = keyGenerator || ((req) => req.ip || req.headers['x-forwarded-for'] || 'global');

  return (req, res, next) => {
    const key = getKey(req);
    const entry = cache.get(key) || { count: 0 };
    entry.count += 1;
    cache.set(key, entry, windowMs);
    if (entry.count > limit) {
      return next(new ApiError(429, 'Too many requests', { code: 'RATE_LIMITED' }));
    }
    return next();
  };
}

module.exports = {
  createRateLimiter
};
