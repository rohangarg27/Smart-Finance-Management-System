import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'finance.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  currency TEXT DEFAULT 'USD',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  balance REAL DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  color TEXT DEFAULT '#a855f7',
  icon TEXT DEFAULT 'tag',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  account_id INTEGER,
  category_id INTEGER,
  amount REAL NOT NULL,
  type TEXT NOT NULL,
  description TEXT,
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  category_id INTEGER,
  name TEXT NOT NULL,
  amount REAL NOT NULL,
  period TEXT DEFAULT 'monthly',
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_tx_user_date ON transactions(user_id, date);
CREATE INDEX IF NOT EXISTS idx_tx_user_cat ON transactions(user_id, category_id);
`);

export default db;

export function seedDefaultCategories(userId) {
  const existing = db.prepare('SELECT COUNT(*) as c FROM categories WHERE user_id=?').get(userId);
  if (existing.c > 0) return;
  const defaults = [
    { name: 'Salary', type: 'income', color: '#10b981', icon: 'briefcase' },
    { name: 'Freelance', type: 'income', color: '#22c55e', icon: 'laptop' },
    { name: 'Groceries', type: 'expense', color: '#f59e0b', icon: 'shopping-cart' },
    { name: 'Dining', type: 'expense', color: '#ef4444', icon: 'utensils' },
    { name: 'Transport', type: 'expense', color: '#3b82f6', icon: 'car' },
    { name: 'Entertainment', type: 'expense', color: '#a855f7', icon: 'film' },
    { name: 'Utilities', type: 'expense', color: '#06b6d4', icon: 'bolt' },
    { name: 'Rent', type: 'expense', color: '#ec4899', icon: 'home' },
    { name: 'Healthcare', type: 'expense', color: '#14b8a6', icon: 'heart' },
    { name: 'Shopping', type: 'expense', color: '#f97316', icon: 'bag' },
  ];
  const stmt = db.prepare('INSERT INTO categories (user_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)');
  const tx = db.transaction(() => {
    for (const c of defaults) stmt.run(userId, c.name, c.type, c.color, c.icon);
  });
  tx();
}
