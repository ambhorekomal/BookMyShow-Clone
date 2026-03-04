import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

const JWT_SECRET = process.env.JWT_SECRET || process.env.SUPABASE_JWT_SECRET || 'change-me-in-production';
const SALT_ROUNDS = 10;

/**
 * Sign up: hash password, insert into users table, return user (no token; frontend can login after).
 * role: 'user' | 'admin' (default 'user')
 */
export async function signUp(email, password, fullName, role = 'user') {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new Error('Email already registered');
  }
  const safeRole = role === 'admin' ? 'admin' : 'user';
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, full_name, role, created_at`,
    [email, password_hash, fullName || null, safeRole]
  );
  return { user: rows[0] };
}

/**
 * Sign in: verify password, return JWT and user.
 */
export async function signIn(email, password) {
  const { rows } = await pool.query(
    'SELECT id, email, full_name, role, password_hash FROM users WHERE email = $1',
    [email]
  );
  if (!rows.length) {
    throw new Error('Invalid email or password');
  }
  const user = rows[0];
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    throw new Error('Invalid email or password');
  }
  const token = jwt.sign(
    { sub: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  const { password_hash: _, ...safeUser } = user;
  return { token, user: safeUser };
}

/**
 * Get user by id (for /auth/me and admin check).
 */
export async function getProfile(userId) {
  const { rows } = await pool.query(
    'SELECT id, email, full_name, role, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (!rows.length) return null;
  return rows[0];
}

export function getJwtSecret() {
  return JWT_SECRET;
}
