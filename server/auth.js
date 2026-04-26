import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db, { seedDefaultCategories } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const TOKEN_EXPIRES = '7d';

export function hashPassword(pw) {
  return bcrypt.hashSync(pw, 10);
}

export function verifyPassword(pw, hash) {
  return bcrypt.compareSync(pw, hash);
}

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRES });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  const token = (auth && auth.startsWith('Bearer ') ? auth.slice(7) : null) || req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ error: 'Invalid token' });
  const user = db.prepare('SELECT id, email, name, currency FROM users WHERE id = ?').get(payload.userId);
  if (!user) return res.status(401).json({ error: 'User not found' });
  req.user = user;
  next();
}

export function registerUser({ email, name, password }) {
  if (!email || !password || !name) throw new Error('Missing fields');
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) throw new Error('Email already registered');
  const hash = hashPassword(password);
  const result = db
    .prepare('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)')
    .run(email.toLowerCase(), name, hash);
  const userId = result.lastInsertRowid;
  seedDefaultCategories(userId);
  // create default cash account
  db.prepare('INSERT INTO accounts (user_id, name, type, balance) VALUES (?, ?, ?, ?)').run(
    userId,
    'Cash',
    'cash',
    0
  );
  return db.prepare('SELECT id, email, name, currency FROM users WHERE id = ?').get(userId);
}

export function loginUser({ email, password }) {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user) throw new Error('Invalid credentials');
  if (!verifyPassword(password, user.password_hash)) throw new Error('Invalid credentials');
  return { id: user.id, email: user.email, name: user.name, currency: user.currency };
}
