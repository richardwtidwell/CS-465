/**
 * Case-insensitive prefix trie supporting deterministic lexical suggestions.
 */
class TrieNode {
  constructor() {
    this.children = new Map();
    this.terminalValues = new Set();
  }
}

class PrefixTrie {
  constructor() {
    this.root = new TrieNode();
    this.size = 0;
  }

  #normalize(input) {
    if (typeof input !== 'string') {
      return '';
    }
    return input.trim().toLowerCase();
  }

  insert(value) {
    const normalized = this.#normalize(value);
    if (!normalized) {
      return false;
    }
    let node = this.root;
    for (const ch of normalized) {
      if (!node.children.has(ch)) {
        node.children.set(ch, new TrieNode());
      }
      node = node.children.get(ch);
    }
    const before = node.terminalValues.size;
    node.terminalValues.add(value);
    if (node.terminalValues.size === before) {
      return false;
    }
    this.size += 1;
    return true;
  }

  bulkInsert(values) {
    if (!Array.isArray(values)) {
      return 0;
    }
    let inserted = 0;
    for (const value of values) {
      if (this.insert(value)) {
        inserted += 1;
      }
    }
    return inserted;
  }

  suggest(prefix, limit = 10) {
    const normalized = this.#normalize(prefix);
    const numericLimit = Number(limit);
    let cappedLimit;
    if (!Number.isFinite(numericLimit)) {
      cappedLimit = 10;
    } else if (numericLimit <= 0) {
      cappedLimit = 0;
    } else {
      cappedLimit = Math.min(Math.floor(numericLimit), 50);
    }
    if (!normalized || cappedLimit === 0) {
      return [];
    }
    let node = this.root;
    for (const ch of normalized) {
      node = node.children.get(ch);
      if (!node) {
        return [];
      }
    }
    const results = [];
    const stack = [{ node, prefix: normalized }];

    while (stack.length && results.length < cappedLimit) {
      const { node: current, prefix: currentPrefix } = stack.pop();
      if (current.terminalValues.size > 0) {
        const sortedValues = Array.from(current.terminalValues).sort((a, b) =>
          a.localeCompare(b, undefined, { sensitivity: 'base' }) || a.localeCompare(b)
        );
        for (const value of sortedValues) {
          results.push(value);
          if (results.length >= cappedLimit) {
            return results;
          }
        }
      }
      const childrenEntries = Array.from(current.children.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .reverse();
      for (const [ch, childNode] of childrenEntries) {
        stack.push({ node: childNode, prefix: currentPrefix + ch });
      }
    }
    return results;
  }
}

module.exports = { PrefixTrie };
