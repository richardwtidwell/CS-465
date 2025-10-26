const Trip = require('../../models/travlr');

/**
 * Normalize pagination input to zero-based offset and limit.
 */
function normalizePagination(page = 1, pageSize = 20) {
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  const safeSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 20;
  const cappedSize = Math.min(safeSize, 100);
  return {
    skip: (safePage - 1) * cappedSize,
    limit: cappedSize,
    page: safePage,
    pageSize: cappedSize
  };
}

function escapeRegex(input) {
  return input.replace(/[|\{}()[\]^$+*?.-]/g, '\$&');
}

function buildSort(sortField = 'startDate', sortOrder = 'asc') {
  const field = ['startDate', 'price', 'capacity', 'booked', 'name'].includes(sortField) ? sortField : 'startDate';
  const order = String(sortOrder).toLowerCase() === 'desc' ? -1 : 1;
  const sort = { [field]: order };
  if (field !== 'name') {
    sort.name = 1;
  }
  return sort;
}

function buildFilters(filters = {}) {
  const query = {};
  if (Array.isArray(filters.codes) && filters.codes.length) {
    query.code = { $in: filters.codes };
  }
  if (Array.isArray(filters.names) && filters.names.length) {
    query.name = { $in: filters.names };
  }
  if (Array.isArray(filters.tags) && filters.tags.length) {
    query.tags = { $in: filters.tags };
  }
  if (Number.isFinite(filters.minPrice) || Number.isFinite(filters.maxPrice)) {
    query.price = {};
    if (Number.isFinite(filters.minPrice)) {
      query.price.$gte = filters.minPrice;
    }
    if (Number.isFinite(filters.maxPrice)) {
      query.price.$lte = filters.maxPrice;
    }
  }
  if (filters.startFrom || filters.startTo) {
    query.startDate = {};
    if (filters.startFrom) {
      query.startDate.$gte = filters.startFrom;
    }
    if (filters.startTo) {
      query.startDate.$lte = filters.startTo;
    }
  }
  if (filters.searchTerm) {
    const escaped = escapeRegex(filters.searchTerm);
    const regex = new RegExp(escaped, 'i');
    query.$or = [{ name: regex }, { code: regex }];
  }
  return query;
}

async function search(filters = {}, sortField, sortOrder, page, pageSize) {
  const sort = buildSort(sortField, sortOrder);
  const pagination = normalizePagination(page, pageSize);
  const query = buildFilters(filters);

  const [items, total] = await Promise.all([
    Trip.find(query)
      .sort(sort)
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean()
      .exec(),
    Trip.countDocuments(query)
  ]);

  return {
    items,
    total,
    page: pagination.page,
    pageSize: pagination.pageSize
  };
}

async function listAllCodesAndNames() {
  return Trip.find({}, { code: 1, name: 1, _id: 0 })
    .sort({ name: 1 })
    .lean()
    .exec();
}

module.exports = {
  search,
  listAllCodesAndNames,
  buildFilters,
  buildSort,
  normalizePagination
};
