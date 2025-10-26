const crypto = require('crypto');
const { LRUCache } = require('../utils/lruCache');
const { PrefixTrie } = require('../utils/prefixTrie');
const tripRepository = require('../repositories/tripRepository');

const DEFAULT_CACHE_CAPACITY = parseInt(process.env.SEARCH_CACHE_CAPACITY, 10) || 200;
const DEFAULT_CACHE_TTL_MS = parseInt(process.env.SEARCH_CACHE_TTL_MS, 10) || 60000;
const DEFAULT_TRIE_REFRESH_MS = parseInt(process.env.TRIE_REFRESH_MS, 10) || 60000;

class TripService {
  constructor({
    repository = tripRepository,
    cacheCapacity = DEFAULT_CACHE_CAPACITY,
    cacheTtlMs = DEFAULT_CACHE_TTL_MS,
    trieRefreshMs = DEFAULT_TRIE_REFRESH_MS,
    now = () => Date.now()
  } = {}) {
    this.repository = repository;
    this.now = now;
    this.cache = new LRUCache({ capacity: cacheCapacity, ttlMs: cacheTtlMs, now: this.now });
    this.trieRefreshMs = trieRefreshMs;
    this.trie = new PrefixTrie();
    this.trieLoadedAt = 0;
    this.trieLoadingPromise = null;
    this.trieRecords = [];
  }

  async ensureTrie(force = false) {
    const nowTs = this.now();
    const stale = nowTs - this.trieLoadedAt > this.trieRefreshMs;
    if (!force && this.trie.size > 0 && !stale) {
      return this.trie;
    }
    if (this.trieLoadingPromise) {
      return this.trieLoadingPromise;
    }
    this.trieLoadingPromise = this.repository.listAllCodesAndNames()
      .then((records) => {
        const trie = new PrefixTrie();
        const names = [];
        for (const record of records) {
          if (record && typeof record.name === 'string') {
            names.push(record.name);
          }
        }
        trie.bulkInsert(names);
        this.trie = trie;
        this.trieRecords = records;
        this.trieLoadedAt = this.now();
        return this.trie;
      })
      .finally(() => {
        this.trieLoadingPromise = null;
      });
    return this.trieLoadingPromise;
  }

  async suggest(q, limit = 10) {
    await this.ensureTrie();
    return this.trie.suggest(q, limit);
  }

  async search(params = {}) {
    const normalized = this.#normalizeSearchParams(params);
    const cacheKey = this.#cacheKey(normalized);
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const filters = await this.#buildFilters(normalized);

    const repoResult = await this.repository.search(
      filters,
      normalized.sortField,
      normalized.sortOrder,
      normalized.page,
      normalized.pageSize
    );

    const payload = { ...repoResult };
    this.cache.set(cacheKey, payload);
    return { ...payload, cached: false };
  }

  getCacheMetrics() {
    return this.cache.getMetrics();
  }

  #normalizeSearchParams(params) {
    const obj = { ...params };
    const trimString = (value) => (typeof value === 'string' ? value.trim() : '');
    const q = trimString(obj.q);
    const page = Number.isInteger(obj.page) ? obj.page : parseInt(obj.page, 10);
    const pageSize = Number.isInteger(obj.pageSize) ? obj.pageSize : parseInt(obj.pageSize, 10);
    const minPrice = this.#toNumber(obj.minPrice);
    const maxPrice = this.#toNumber(obj.maxPrice);
    const startFrom = this.#toDate(obj.startFrom);
    const startTo = this.#toDate(obj.startTo);
    const tagValues = Array.isArray(obj.tags)
      ? obj.tags.map((tag) => (typeof tag === 'string' ? tag.trim() : tag)).filter(Boolean)
      : typeof obj.tags === 'string' && obj.tags.length
        ? obj.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
        : [];
    const tags = Array.from(new Set(tagValues)).sort((a, b) => a.localeCompare(b));

    let safeMinPrice = minPrice;
    let safeMaxPrice = maxPrice;
    if (Number.isFinite(minPrice) && Number.isFinite(maxPrice) && minPrice > maxPrice) {
      safeMinPrice = maxPrice;
      safeMaxPrice = minPrice;
    }

    let startRangeFrom = startFrom;
    let startRangeTo = startTo;
    if (startFrom && startTo && startFrom > startTo) {
      startRangeFrom = startTo;
      startRangeTo = startFrom;
    }

    const sortField = typeof obj.sort === 'string' ? obj.sort : undefined;
    const sortOrder = typeof obj.order === 'string' ? obj.order : undefined;

    return {
      q,
      page: Number.isInteger(page) && page > 0 ? page : 1,
      pageSize: Number.isInteger(pageSize) && pageSize > 0 ? Math.min(pageSize, 100) : 20,
      sortField: sortField || 'startDate',
      sortOrder: sortOrder || 'asc',
      minPrice: Number.isFinite(safeMinPrice) && safeMinPrice >= 0 ? safeMinPrice : undefined,
      maxPrice: Number.isFinite(safeMaxPrice) ? safeMaxPrice : undefined,
      startFrom: startRangeFrom,
      startTo: startRangeTo,
      tags,
    };
  }

  async #buildFilters(normalized) {
    const filters = {
      tags: normalized.tags,
      minPrice: normalized.minPrice,
      maxPrice: normalized.maxPrice,
      startFrom: normalized.startFrom,
      startTo: normalized.startTo
    };

    if (!normalized.q) {
      return filters;
    }

    const qLower = normalized.q.toLowerCase();
    const names = new Set();
    const codes = new Set();
    let searchTerm = null;

    if (qLower.length <= 3) {
      await this.ensureTrie();
      for (const suggestion of this.trie.suggest(normalized.q, 200)) {
        names.add(suggestion);
      }
      for (const record of this.trieRecords) {
        if (record.code && record.code.toLowerCase().startsWith(qLower)) {
          codes.add(record.code);
          if (codes.size >= 50) break;
        }
      }
      if (names.size === 0 && codes.size === 0) {
        searchTerm = normalized.q;
      }
    } else {
      searchTerm = normalized.q;
      await this.ensureTrie();
      for (const record of this.trieRecords) {
        if (record.name && record.name.toLowerCase().includes(qLower)) {
          names.add(record.name);
          if (names.size >= 200) break;
        }
      }
      let codeCount = 0;
      for (const record of this.trieRecords) {
        if (record.code && record.code.toLowerCase().includes(qLower)) {
          codes.add(record.code);
          codeCount += 1;
          if (codeCount >= 50) break;
        }
      }
    }

    if (names.size > 0) {
      filters.names = Array.from(names);
    }
    if (codes.size > 0) {
      filters.codes = Array.from(codes);
    }
    if (searchTerm) {
      filters.searchTerm = searchTerm;
    }

    return filters;
  }

  #toNumber(value) {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  #toDate(value) {
    if (!value) {
      return undefined;
    }
    if (value instanceof Date) {
      return Number.isFinite(value.getTime()) ? value : undefined;
    }
    const parsed = new Date(value);
    return Number.isFinite(parsed.getTime()) ? parsed : undefined;
  }

  #cacheKey(payload) {
    const stable = this.#stableStringify(payload);
    return crypto.createHash('sha1').update(stable).digest('hex');
  }

  #stableStringify(value) {
    if (value === undefined) return 'undefined';
    if (value === null) return 'null';
    if (value instanceof Date) {
      return JSON.stringify(value.toISOString());
    }
    if (typeof value !== 'object') {
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      return `[${value.map((item) => this.#stableStringify(item)).join(',')}]`;
    }
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${this.#stableStringify(value[key])}`);
    return `{${entries.join(',')}}`;
  }
}

module.exports = {
  TripService,
  tripService: new TripService()
};
