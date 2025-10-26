const mongoose = require('mongoose');
const { ApiError, validationError } = require('../src/utils/errors');
require('../models/travlr');

const Model = mongoose.model('trips');

const requiredStringFields = ['code', 'name', 'length', 'resort', 'image', 'description'];

function toTrimmedString(value) {
  if (value === undefined || value === null) return undefined;
  const result = String(value).trim();
  return result.length ? result : undefined;
}

function toNumber(value, { min = undefined } = {}) {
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

function toInteger(value, { min = undefined } = {}) {
  const numeric = toNumber(value, { min });
  if (numeric === undefined) {
    return undefined;
  }
  if (Number.isNaN(numeric)) {
    return NaN;
  }
  return Math.floor(numeric);
}

function toDate(value) {
  if (!value) {
    return undefined;
  }
  const candidate = value instanceof Date ? value : new Date(value);
  return Number.isFinite(candidate.getTime()) ? candidate : NaN;
}

function parseTags(input) {
  if (input === undefined || input === null) {
    return [];
  }
  const list = Array.isArray(input) ? input : String(input).split(',');
  const set = new Set();
  for (const entry of list) {
    if (entry === undefined || entry === null) continue;
    const trimmed = String(entry).trim();
    if (trimmed) {
      set.add(trimmed);
    }
    if (set.size >= 20) break;
  }
  return Array.from(set);
}

function buildCreatePayload(body = {}) {
  const errors = [];
  const payload = {};

  for (const field of requiredStringFields) {
    const value = toTrimmedString(body[field]);
    if (!value) {
      errors.push({ field, message: `${field} is required` });
    } else {
      payload[field] = value;
    }
  }

  const startDateInput = body.startDate ?? body.start;
  const startDate = toDate(startDateInput);
  if (startDate === undefined || Number.isNaN(startDate)) {
    errors.push({ field: 'startDate', message: 'startDate is required and must be a valid date' });
  } else {
    payload.startDate = startDate;
    payload.start = startDate;
  }

  const price = toNumber(body.price ?? body.perPerson, { min: 0 });
  if (price === undefined || Number.isNaN(price)) {
    errors.push({ field: 'price', message: 'price is required and must be a non-negative number' });
  } else {
    payload.price = price;
  }

  const capacity = toInteger(body.capacity ?? 0, { min: 0 });
  if (Number.isNaN(capacity)) {
    errors.push({ field: 'capacity', message: 'capacity must be a non-negative integer' });
  } else {
    payload.capacity = capacity ?? 0;
  }

  const booked = toInteger(body.booked ?? 0, { min: 0 });
  if (Number.isNaN(booked)) {
    errors.push({ field: 'booked', message: 'booked must be a non-negative integer' });
  } else {
    payload.booked = booked ?? 0;
  }

  if (Number.isInteger(payload.capacity) && Number.isInteger(payload.booked) && payload.booked > payload.capacity) {
    errors.push({ field: 'booked', message: 'booked cannot exceed capacity' });
  }

  payload.tags = parseTags(body.tags);

  return { payload, errors };
}

function buildUpdatePayload(body = {}) {
  const errors = [];
  const payload = {};

  for (const field of requiredStringFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      const value = toTrimmedString(body[field]);
      if (!value) {
        errors.push({ field, message: `${field} must be a non-empty string` });
      } else {
        payload[field] = value;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'startDate') || Object.prototype.hasOwnProperty.call(body, 'start')) {
    const candidate = toDate(body.startDate ?? body.start);
    if (!candidate || Number.isNaN(candidate)) {
      errors.push({ field: 'startDate', message: 'startDate must be a valid date' });
    } else {
      payload.startDate = candidate;
      payload.start = candidate;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'price') || Object.prototype.hasOwnProperty.call(body, 'perPerson')) {
    const price = toNumber(body.price ?? body.perPerson, { min: 0 });
    if (price === undefined || Number.isNaN(price)) {
      errors.push({ field: 'price', message: 'price must be a non-negative number' });
    } else {
      payload.price = price;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'capacity')) {
    const capacity = toInteger(body.capacity, { min: 0 });
    if (Number.isNaN(capacity)) {
      errors.push({ field: 'capacity', message: 'capacity must be a non-negative integer' });
    } else {
      payload.capacity = capacity;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'booked')) {
    const booked = toInteger(body.booked, { min: 0 });
    if (Number.isNaN(booked)) {
      errors.push({ field: 'booked', message: 'booked must be a non-negative integer' });
    } else {
      payload.booked = booked;
    }
  }

  if (payload.capacity !== undefined && payload.booked !== undefined && payload.booked > payload.capacity) {
    errors.push({ field: 'booked', message: 'booked cannot exceed capacity' });
  }

  if (Object.prototype.hasOwnProperty.call(body, 'tags')) {
    payload.tags = parseTags(body.tags);
  }

  return { payload, errors };
}

const tripsList = async (req, res, next) => {
  try {
    const trips = await Model.find({}).lean().exec();
    return res.status(200).json(trips);
  } catch (err) {
    return next(err);
  }
};

const tripsFindByCode = async (req, res, next) => {
  try {
    const tripCode = toTrimmedString(req.params.tripCode);
    if (!tripCode) {
      throw validationError([{ field: 'tripCode', message: 'tripCode is required' }]);
    }
    const docs = await Model.find({ code: tripCode }).lean().exec();
    if (!docs || docs.length === 0) {
      throw new ApiError(404, 'Trip not found', { code: 'NOT_FOUND' });
    }
    return res.status(200).json(docs);
  } catch (err) {
    return next(err);
  }
};

const tripsFindById = async (req, res, next) => {
  try {
    const tripId = toTrimmedString(req.params.tripId);
    if (!tripId) {
      throw validationError([{ field: 'tripId', message: 'tripId parameter required' }]);
    }
    const doc = await Model.findById(tripId).lean().exec();
    if (!doc) {
      throw new ApiError(404, 'Trip not found', { code: 'NOT_FOUND' });
    }
    return res.status(200).json(doc);
  } catch (err) {
    return next(err);
  }
};

const tripsAddTrip = async (req, res, next) => {
  try {
    const { payload, errors } = buildCreatePayload(req.body || {});
    if (errors.length) {
      throw validationError(errors);
    }
    const trip = new Model(payload);
    const saved = await trip.save();
    return res.status(201).json(saved.toJSON());
  } catch (err) {
    return next(err);
  }
};

const tripsUpdateTrip = async (req, res, next) => {
  try {
    const tripId = toTrimmedString(req.params.tripId);
    if (!tripId) {
      throw validationError([{ field: 'tripId', message: 'tripId parameter required' }]);
    }
    const { payload, errors } = buildUpdatePayload(req.body || {});
    if (errors.length) {
      throw validationError(errors);
    }
    const updated = await Model.findByIdAndUpdate(tripId, payload, { new: true, runValidators: true }).lean().exec();
    if (!updated) {
      throw new ApiError(404, 'Trip not found', { code: 'NOT_FOUND' });
    }
    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  tripsList,
  tripsFindByCode,
  tripsFindById,
  tripsAddTrip,
  tripsUpdateTrip
};
