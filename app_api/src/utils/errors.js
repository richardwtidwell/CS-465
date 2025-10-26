class ApiError extends Error {
  constructor(status, message, { code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = Number.isInteger(status) ? status : 500;
    this.code = code;
    this.details = details;
  }

  toJSON() {
    const payload = {
      message: this.message,
      code: this.code
    };
    if (this.details) {
      payload.details = this.details;
    }
    return payload;
  }
}

function validationError(errors) {
  return new ApiError(400, 'Validation failed', {
    code: 'VALIDATION_ERROR',
    details: errors
  });
}

module.exports = {
  ApiError,
  validationError
};
