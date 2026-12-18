import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Verify JWT Bearer token from the Authorization header and attach decoded user to req.user.
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication token required' });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ message: 'Authentication token required' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
      name: payload.name,
    };
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Authentication token expired'
        : 'Invalid authentication token';
    return res.status(401).json({ message });
  }
}

/**
 * Restrict route access to users matching one of the allowed roles.
 * Must be placed after requireAuth.
 *
 * @param {...string} roles - Permitted user roles (e.g. 'admin', 'rider')
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient permissions' });
    }

    return next();
  };
}
