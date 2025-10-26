const { PrefixTrie } = require('../utils/prefixTrie');
const { LRUCache } = require('../utils/lruCache');

function hrtimeMs(start, end) {
  return Number(end - start) / 1e6;
}

function randomWord(length) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return out;
}

function buildSyntheticTerms(count) {
  const terms = [];
  for (let i = 0; i < count; i += 1) {
    const prefix = `Trip${String(i).padStart(5, '0')}`;
    terms.push(`${prefix} ${randomWord(6)}`);
  }
  return terms;
}

function benchmarkTrie({ termCount = 100000, sampleSize = 100 } = {}) {
  const trie = new PrefixTrie();
  const terms = buildSyntheticTerms(termCount);
  const buildStart = process.hrtime.bigint();
  trie.bulkInsert(terms);
  const buildEnd = process.hrtime.bigint();

  const prefixes = [];
  for (let i = 0; i < sampleSize; i += 1) {
    const term = terms[Math.floor(Math.random() * terms.length)];
    prefixes.push(term.slice(0, 3));
  }

  const suggestStart = process.hrtime.bigint();
  for (const prefix of prefixes) {
    trie.suggest(prefix, 10);
  }
  const suggestEnd = process.hrtime.bigint();

  return {
    buildMs: hrtimeMs(buildStart, buildEnd),
    suggestAvgMs: hrtimeMs(suggestStart, suggestEnd) / prefixes.length,
    termCount,
    sampleSize
  };
}

function benchmarkLRU({ capacity = 5000, operations = 50000 } = {}) {
  const cache = new LRUCache({ capacity });
  const keys = Array.from({ length: capacity * 2 }, (_, i) => `key-${i}`);
  const start = process.hrtime.bigint();
  for (let i = 0; i < operations; i += 1) {
    const key = keys[i % keys.length];
    if (cache.get(key) === undefined) {
      cache.set(key, i);
    }
  }
  const end = process.hrtime.bigint();
  const metrics = cache.getMetrics();
  return {
    capacity,
    operations,
    elapsedMs: hrtimeMs(start, end),
    metrics
  };
}

function run() {
  const trieResult = benchmarkTrie();
  console.log(JSON.stringify({ benchmark: 'trie', ...trieResult }));

  const lruResult = benchmarkLRU();
  console.log(JSON.stringify({ benchmark: 'lru', ...lruResult }));
}

if (require.main === module) {
  run();
}

module.exports = {
  benchmarkTrie,
  benchmarkLRU
};
