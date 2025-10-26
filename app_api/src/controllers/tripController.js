const { tripService } = require('../services/tripService');
const { validateSuggestQuery, validateSearchQuery } = require('../validation/tripValidation');

async function handleSuggest(req, res, next) {
  try {
    const params = validateSuggestQuery(req.query);
    const items = await tripService.suggest(params.q, params.limit);
    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
}

async function handleSearch(req, res, next) {
  try {
    const params = validateSearchQuery(req.query);
    const result = await tripService.search(params);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  handleSuggest,
  handleSearch
};
