const { test, describe, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { LRUCache } = require('../app_api/src/utils/lruCache');

describe('LRUCache', () => {
  let clock;

  beforeEach(() => {
    clock = { now: 0 };
  });

  const makeCache = (options = {}) => new LRUCache({ capacity: 3, now: () => clock.now, ...options });

  test('returns undefined for missing keys and tracks misses', () => {
    const cache = makeCache();
    assert.equal(cache.get('missing'), undefined);
    assert.deepEqual(cache.getMetrics(), { hits: 0, misses: 1, evictions: 0, sets: 0 });
  });

  test('stores and retrieves values while respecting LRU order', () => {
    const cache = makeCache();
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    assert.equal(cache.get('a'), 1);
    cache.set('d', 4);
    assert.equal(cache.get('b'), undefined); // evicted first
    assert.deepEqual(cache.getMetrics(), {
      hits: 1,
      misses: 1,
      evictions: 1,
      sets: 4
    });
  });

  test('respects TTL and removes expired entries lazily', () => {
    const cache = makeCache({ ttlMs: 1000 });
    cache.set('ephemeral', 42);
    clock.now = 999;
    assert.equal(cache.get('ephemeral'), 42);
    clock.now = 1001;
    assert.equal(cache.get('ephemeral'), undefined);
    assert.equal(cache.size(), 0);
  });

  test('supports per-entry TTL overrides', () => {
    const cache = makeCache({ ttlMs: 1000 });
    cache.set('short', 'x', 100);
    cache.set('long', 'y');
    clock.now = 150;
    assert.equal(cache.get('short'), undefined);
    assert.equal(cache.get('long'), 'y');
  });

  test('delete removes entries without affecting others', () => {
    const cache = makeCache();
    cache.set('a', 1);
    cache.set('b', 2);
    assert.equal(cache.delete('a'), true);
    assert.equal(cache.get('a'), undefined);
    assert.equal(cache.get('b'), 2);
  });
});
