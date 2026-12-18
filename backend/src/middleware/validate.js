/**
 * Create middleware that ensures required fields are present and non-empty in req.body.
 *
 * @param {string[]} requiredFields - List of body keys required for the request
 */
export function requireFields(requiredFields) {
  return (req, res, next) => {
    const body = req.body || {};
    const missing = requiredFields.filter((field) => {
      const value = body[field];
      return (
        value === undefined ||
        value === null ||
        typeof value !== 'string' ||
        value.trim() === ''
      );
    });

    if (missing.length > 0) {
      return res.status(400).json({
        message: `Missing required fields: ${missing.join(', ')}`,
      });
    }

    return next();
  };
}

/**
 * Validate that a route param is a positive integer ID.
 *
 * @param {string} [paramName='id'] - Name of the route parameter
 */
export function validatePositiveIntParam(paramName = 'id') {
  return (req, res, next) => {
    const raw = req.params[paramName];
    const parsed = Number(raw);

    if (
      !/^[0-9]+$/.test(raw) ||
      parsed > 2147483647 ||
      !Number.isInteger(parsed) ||
      parsed <= 0
    ) {
      return res.status(400).json({
        message: `Invalid ${paramName} parameter: expected a positive integer`,
      });
    }

    return next();
  };
}
