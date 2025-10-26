const { validationError } = require('../utils/errors');

const SORT_FIELDS = new Set(['startDate', 'price', 'capacity', 'booked', 'name']);
const ORDER_VALUES = new Set(['asc', 'desc']);

function coerceString(value) {
  if (value === undefined || value === null) {
    return undefined;
  }
  return String(value);
}

function toPositiveInt(value, { min = 1, max = Number.MAX_SAFE_INTEGER, defaultValue } = {}) {
  if (value === undefined || value === null || value === '') {
    return typeof defaultValue === 'number' ? defaultValue : undefined;
  }
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return NaN;
  }
  const intVal = Math.floor(numeric);
  if (intVal < min || intVal > max) {
    return NaN;
  }
  return intVal;
}

function toNumber(value, { min } = {}) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return NaN;
  }
  if (Number.isFinite(min) && numeric < min) {
    return NaN;
  }
  return numeric;
}

function toDate(value) {
  if (!value) {
    return undefined;
  }
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? value : null;
  }
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

function normalizeTags(raw) {
  if (raw === undefined || raw === null) {
    return [];
  }
  const values = Array.isArray(raw) ? raw : String(raw).split(',');
  const unique = new Set();
  for (const entry of values) {
    if (entry === undefined || entry === null) continue;
    const trimmed = String(entry).trim();
    if (trimmed) {
      unique.add(trimmed);
    }
    if (unique.size >= 20) {
      break;
    }
  }
  return Array.from(unique);
}

function validateSuggestQuery(query = {}) {
  const errors = [];
  const qValue = coerceString(query.q);
  const q = qValue ? qValue.trim() : '';
  if (!q) {
    errors.push({ field: 'q', message: 'query parameter "q" is required' });
  } else if (q.length > 80) {
    errors.push({ field: 'q', message: 'query parameter "q" must be ≤ 80 characters' });
  }

  const limit = toPositiveInt(query.limit, { min: 1, max: 50, defaultValue: 10 });
  if (Number.isNaN(limit)) {
    errors.push({ field: 'limit', message: 'limit must be an integer between 1 and 50' });
  }

  if (errors.length) {
    throw validationError(errors);
  }

  return { q, limit: limit ?? 10 };
}

function validateSearchQuery(query = {}) {
  const errors = [];
  const qValue = coerceString(query.q);
  const q = qValue ? qValue.trim() : undefined;
  if (q && q.length > 120) {
    errors.push({ field: 'q', message: 'q must be ≤ 120 characters' });
  }

  const page = toPositiveInt(query.page, { min: 1, max: 100000, defaultValue: 1 });
  if (Number.isNaN(page)) {
    errors.push({ field: 'page', message: 'page must be a positive integer' });
  }

  const pageSize = toPositiveInt(query.pageSize, { min: 1, max: 100, defaultValue: 20 });
  if (Number.isNaN(pageSize)) {
    errors.push({ field: 'pageSize', message: 'pageSize must be between 1 and 100' });
  }

  const sortRaw = coerceString(query.sort);
  const sort = sortRaw ? sortRaw.trim() : 'startDate';
  if (sort && !SORT_FIELDS.has(sort)) {
    errors.push({ field: 'sort', message: `sort must be one of: ${Array.from(SORT_FIELDS).join(', ')}` });
  }

  const orderRaw = coerceString(query.order);
  const order = orderRaw ? orderRaw.trim().toLowerCase() : 'asc';
  if (order && !ORDER_VALUES.has(order)) {
    errors.push({ field: 'order', message: 'order must be "asc" or "desc"' });
  }

  const minPriceRaw = toNumber(query.minPrice, { min: 0 });
  if (Number.isNaN(minPriceRaw)) {
    errors.push({ field: 'minPrice', message: 'minPrice must be a non-negative number' });
  }
  const maxPriceRaw = toNumber(query.maxPrice, { min: 0 });
  if (Number.isNaN(maxPriceRaw)) {
    errors.push({ field: 'maxPrice', message: 'maxPrice must be a non-negative number' });
  }

  const startFrom = toDate(query.startFrom);
  if (startFrom === null) {
    errors.push({ field: 'startFrom', message: 'startFrom must be an ISO date' });
  }
  const startTo = toDate(query.startTo);
  if (startTo === null) {
    errors.push({ field: 'startTo', message: 'startTo must be an ISO date' });
  }

  const hasMin = minPriceRaw !== undefined && !Number.isNaN(minPriceRaw);
  const hasMax = maxPriceRaw !== undefined && !Number.isNaN(maxPriceRaw);

  if (hasMin && hasMax && minPriceRaw > maxPriceRaw) {
    errors.push({ field: 'price', message: 'minPrice cannot exceed maxPrice' });
  }
  if (startFrom instanceof Date && startTo instanceof Date && startFrom > startTo) {
    errors.push({ field: 'startDate', message: 'startFrom cannot be after startTo' });
  }

  const tags = normalizeTags(query.tags);
  if (tags.length > 20) {
    errors.push({ field: 'tags', message: 'tags cannot exceed 20 entries' });
  }

  if (errors.length) {
    throw validationError(errors);
  }

  return {
    q,
    page,
    pageSize,
    sort,
    order,
    minPrice: hasMin ? minPriceRaw : undefined,
    maxPrice: hasMax ? maxPriceRaw : undefined,
    startFrom: startFrom instanceof Date ? startFrom : undefined,
    startTo: startTo instanceof Date ? startTo : undefined,
    tags
  };
}

module.exports = {
  validateSuggestQuery,
  validateSearchQuery
};
