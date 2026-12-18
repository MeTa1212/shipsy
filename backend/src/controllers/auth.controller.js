import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';

/**
 * POST /api/auth/login
 * Authenticate a user by email and password and return a signed JWT.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const result = await query(
      'SELECT id, name, email, password_hash, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [normalizedEmail],
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(
      String(password),
      user.password_hash,
    );
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn },
    );

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Return the authenticated user's profile.
 */
export async function getMe(req, res, next) {
  try {
    const {
      rows: [user],
    } = await query(
      'SELECT u.id,u.name,u.email,u.role,r.id rider_id,r.lat,r.lng FROM users u LEFT JOIN riders r ON r.user_id=u.id WHERE u.id=$1',
      [req.user.id],
    );
    if (!user) return res.status(401).json({ message: 'Unknown user' });
    return res.json(user);
  } catch (error) {
    return next(error);
  }
}
