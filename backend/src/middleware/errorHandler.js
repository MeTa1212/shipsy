import { env } from '../config/env.js';

/**
 * Custom HTTP error with an explicit status code.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Fallback middleware for unmatched routes.
 */
export function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';

  // Handle malformed JSON request bodies
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  // Handle common PostgreSQL constraint errors cleanly
  if (err.code === '23505') {
    statusCode = 409;
    message = 'Resource already exists';
  } else if (err.code === '23503' || err.code === '23514' || err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid data reference or value';
  }

  if (statusCode >= 500) {
    console.error('[ErrorHandler]', err);
  }

  const response = { message: statusCode >= 500 ? 'Internal server error' : message };
  if (err.details) {
    response.details = err.details;
  }
  if (env.nodeEnv === 'development' && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}
