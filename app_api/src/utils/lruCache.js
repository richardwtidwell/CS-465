/**
 * Least Recently Used cache with optional TTL and metrics.
 * Uses a classic hash map + doubly linked list for O(1) operations.
 */
class LRUNode {
  constructor(key, value, expiresAt = null) {
    this.key = key;
    this.value = value;
    this.expiresAt = expiresAt;
    this.prev = null;
    this.next = null;
  }
}

class LRUCache {
  /**
   * @param {object} opts
   * @param {number} opts.capacity Maximum number of live entries (must be >=1)
   * @param {number} [opts.ttlMs] Default time-to-live per entry in milliseconds
   * @param {() => number} [opts.now] Time supplier for TTL checks (defaults to Date.now)
   */
  constructor({ capacity, ttlMs = null, now = () => Date.now() } = {}) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error('LRUCache requires a positive integer capacity');
    }
    this.capacity = capacity;
    this.ttlMs = Number.isFinite(ttlMs) && ttlMs > 0 ? ttlMs : null;
    this.now = now;
    this.map = new Map();
    this.head = null;
    this.tail = null;
    this.metrics = {
      hits: 0,
      misses: 0,
      evictions: 0,
      sets: 0
    };
  }

  size() {
    return this.map.size;
  }

  getMetrics() {
    return { ...this.metrics };
  }

  clearMetrics() {
    this.metrics = { hits: 0, misses: 0, evictions: 0, sets: 0 };
  }

  has(key) {
    const node = this.map.get(key);
    if (!node) return false;
    if (this.#isExpired(node)) {
      this.#evictNode(node);
      return false;
    }
    return true;
  }

  get(key) {
    const node = this.map.get(key);
    if (!node) {
      this.metrics.misses += 1;
      return undefined;
    }
    if (this.#isExpired(node)) {
      this.metrics.misses += 1;
      this.#evictNode(node);
      return undefined;
    }
    this.#moveToFront(node);
    this.metrics.hits += 1;
    return node.value;
  }

  set(key, value, ttlOverrideMs = null) {
    let node = this.map.get(key);
    if (node && this.#isExpired(node)) {
      this.#evictNode(node);
      node = null;
    }
    const ttlMs = Number.isFinite(ttlOverrideMs) && ttlOverrideMs > 0 ? ttlOverrideMs : this.ttlMs;
    const expiresAt = ttlMs ? this.now() + ttlMs : null;

    if (node) {
      node.value = value;
      node.expiresAt = expiresAt;
      this.#moveToFront(node);
    } else {
      node = new LRUNode(key, value, expiresAt);
      this.#addToFront(node);
      this.map.set(key, node);
      if (this.map.size > this.capacity) {
        this.#removeLast();
      }
    }
    this.metrics.sets += 1;
    return value;
  }

  delete(key) {
    const node = this.map.get(key);
    if (!node) return false;
    this.#detach(node);
    this.map.delete(key);
    return true;
  }

  clear() {
    this.map.clear();
    this.head = null;
    this.tail = null;
  }

  keys() {
    return Array.from(this.map.keys());
  }

  #isExpired(node) {
    return node.expiresAt !== null && node.expiresAt <= this.now();
  }

  #moveToFront(node) {
    if (this.head === node) return;
    this.#detach(node);
    this.#addToFront(node);
  }

  #addToFront(node) {
    node.prev = null;
    node.next = this.head;
    if (this.head) {
      this.head.prev = node;
    }
    this.head = node;
    if (!this.tail) {
      this.tail = node;
    }
  }

  #removeLast() {
    if (!this.tail) return;
    const node = this.tail;
    this.#detach(node);
    this.map.delete(node.key);
    this.metrics.evictions += 1;
  }

  #evictNode(node) {
    this.#detach(node);
    this.map.delete(node.key);
    this.metrics.evictions += 1;
  }

  #detach(node) {
    if (node.prev) {
      node.prev.next = node.next;
    }
    if (node.next) {
      node.next.prev = node.prev;
    }
    if (this.head === node) {
      this.head = node.next;
    }
    if (this.tail === node) {
      this.tail = node.prev;
    }
    node.prev = null;
    node.next = null;
  }
}

module.exports = { LRUCache };
