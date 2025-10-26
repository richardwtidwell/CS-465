const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { PrefixTrie } = require('../app_api/src/utils/prefixTrie');

describe('PrefixTrie', () => {
  test('inserts and suggests values case-insensitively', () => {
    const trie = new PrefixTrie();
    trie.insert('Alpine Adventure');
    trie.insert('albatross Cruise');
    const results = trie.suggest('al');
    assert.deepEqual(results, ['albatross Cruise', 'Alpine Adventure']);
  });

  test('ignores empty or whitespace-only inserts', () => {
    const trie = new PrefixTrie();
    assert.equal(trie.insert('   '), false);
    assert.equal(trie.size, 0);
  });

  test('enforces deterministic lexical order and limit', () => {
    const trie = new PrefixTrie();
    trie.bulkInsert(['Zeta', 'Alpha', 'Alpine', 'Beta']);
    const results = trie.suggest('a', 1);
    assert.deepEqual(results, ['Alpha']);
    const topThree = trie.suggest('a', 3);
    assert.deepEqual(topThree, ['Alpha', 'Alpine']);
  });

  test('returns empty array for unknown prefixes or zero limit', () => {
    const trie = new PrefixTrie();
    trie.insert('Trail Head');
    assert.deepEqual(trie.suggest('zzz'), []);
    assert.deepEqual(trie.suggest('trail', 0), []);
  });
});
