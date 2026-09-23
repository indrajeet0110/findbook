/**
 * In-Memory Cache System (Pure Code, Zero External Dependencies)
 * Provides ultra-fast sub-millisecond data retrieval and automatic TTL expiry.
 */

class MemoryCache {
  constructor(maxItems = 3000) {
    this.store = new Map();
    this.maxItems = maxItems;
    this.hits = 0;
    this.misses = 0;

    // Background cleanup of expired items every 60 seconds
    this.cleanupTimer = setInterval(() => {
      this.purgeExpired();
    }, 60 * 1000);

    // Prevent timer from holding process open if needed
    if (this.cleanupTimer.unref) {
      this.cleanupTimer.unref();
    }
  }

  /**
   * Set a cached value
   * @param {string} key 
   * @param {*} data 
   * @param {number} ttlSeconds 
   * @param {string[]} tags 
   */
  set(key, data, ttlSeconds = 180, tags = []) {
    if (!key) return;

    // Enforce max bounds by evicting oldest item if limit exceeded
    if (this.store.size >= this.maxItems) {
      const firstKey = this.store.keys().next().value;
      if (firstKey) this.store.delete(firstKey);
    }

    const expiresAt = Date.now() + (ttlSeconds * 1000);
    this.store.set(key, {
      data,
      expiresAt,
      tags: Array.isArray(tags) ? tags : [tags]
    });
  }

  /**
   * Get a cached value
   * @param {string} key 
   * @returns {*|null}
   */
  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return null;
    }

    this.hits++;
    return entry.data;
  }

  /**
   * Delete a specific cache key
   * @param {string} key 
   */
  del(key) {
    return this.store.delete(key);
  }

  /**
   * Invalidate all cache entries matching a tag (e.g. 'books', 'categories')
   * @param {string} tag 
   * @returns {number} count of deleted keys
   */
  invalidateTag(tag) {
    let count = 0;
    for (const [key, entry] of this.store.entries()) {
      if (entry.tags && entry.tags.includes(tag)) {
        this.store.delete(key);
        count++;
      }
    }
    return count;
  }

  /**
   * Invalidate all cache entries whose keys match a string or regex pattern
   * @param {string|RegExp} pattern 
   */
  invalidatePattern(pattern) {
    let count = 0;
    const regex = typeof pattern === 'string' ? new RegExp(pattern, 'i') : pattern;
    for (const key of this.store.keys()) {
      if (regex.test(key)) {
        this.store.delete(key);
        count++;
      }
    }
    return count;
  }

  /**
   * Purge expired items
   */
  purgeExpired() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Clear all cache entries
   */
  clear() {
    this.store.clear();
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Get diagnostic statistics
   */
  getStats() {
    return {
      size: this.store.size,
      maxItems: this.maxItems,
      hits: this.hits,
      misses: this.misses,
      hitRate: this.hits + this.misses > 0 
        ? `${((this.hits / (this.hits + this.misses)) * 100).toFixed(1)}%` 
        : '0%'
    };
  }
}

// Global in-memory cache singleton
export const memoryCache = new MemoryCache(3000);

/**
 * Express middleware to cache GET endpoint responses
 * @param {number} [ttlSeconds=180] - Cache lifespan in seconds
 * @param {string} [tag='general'] - Tag for group invalidation (e.g. 'books')
 */
export const cacheResponse = (ttlSeconds = 180, tag = 'general') => {
  return (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Build unique cache key using the full request URL
    const cacheKey = `${req.baseUrl || ''}${req.path}?${JSON.stringify(req.query || {})}`;
    const cachedData = memoryCache.get(cacheKey);

    if (cachedData !== null) {
      res.setHeader('X-Cache', 'HIT');
      res.setHeader('Cache-Control', `public, max-age=${Math.min(ttlSeconds, 60)}`);
      return res.json(cachedData);
    }

    res.setHeader('X-Cache', 'MISS');

    // Intercept res.json to store successful responses in memory
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      // Only cache 2xx successful responses
      if (res.statusCode >= 200 && res.statusCode < 300 && body) {
        memoryCache.set(cacheKey, body, ttlSeconds, [tag]);
      }
      return originalJson(body);
    };

    next();
  };
};

/**
 * Express middleware to automatically invalidate cache tags after mutations
 * @param {string|string[]} tags - Tag(s) to invalidate (e.g. 'books', 'categories')
 */
export const invalidateCache = (tags) => {
  const tagList = Array.isArray(tags) ? tags : [tags];
  return (req, res, next) => {
    // Invalidate on response completion if status is 2xx
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        tagList.forEach(t => memoryCache.invalidateTag(t));
      }
    });
    next();
  };
};

export default {
  memoryCache,
  cacheResponse,
  invalidateCache
};
