import express from 'express';
import db from './db.js';
import { authMiddleware, registerUser, loginUser, signToken } from './auth.js';

const router = express.Router();

// ---------- Auth ----------
router.post('/auth/register', (req, res) => {
  try {
    const { email, name, password } = req.body || {};
    if (!email || !password || !name) return res.status(400).json({ error: 'Email, name and password are required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const user = registerUser({ email, name, password });
    const token = signToken({ userId: user.id });
    res.cookie('token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ user, token });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/auth/login', (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = loginUser({ email, password });
    const token = signToken({ userId: user.id });
    res.cookie('token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ user, token });
  } catch (e) {
    res.status(401).json({ error: e.message });
  }
});

router.post('/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

router.get('/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

router.patch('/auth/me', authMiddleware, (req, res) => {
  const { name, currency } = req.body || {};
  const updates = [];
  const values = [];
  if (name) { updates.push('name = ?'); values.push(name); }
  if (currency) { updates.push('currency = ?'); values.push(currency); }
  if (updates.length === 0) return res.json({ user: req.user });
  values.push(req.user.id);
  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  const user = db.prepare('SELECT id, email, name, currency FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

// ---------- Accounts ----------
router.get('/accounts', authMiddleware, (req, res) => {
  const accounts = db.prepare('SELECT * FROM accounts WHERE user_id = ? ORDER BY id').all(req.user.id);
  res.json({ accounts });
});

router.post('/accounts', authMiddleware, (req, res) => {
  const { name, type, balance, currency } = req.body || {};
  if (!name || !type) return res.status(400).json({ error: 'Name and type required' });
  const result = db
    .prepare('INSERT INTO accounts (user_id, name, type, balance, currency) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, name, type, Number(balance) || 0, currency || req.user.currency || 'USD');
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(result.lastInsertRowid);
  res.json({ account });
});

router.patch('/accounts/:id', authMiddleware, (req, res) => {
  const { name, type, balance, currency } = req.body || {};
  const a = db.prepare('SELECT * FROM accounts WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!a) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE accounts SET name=?, type=?, balance=?, currency=? WHERE id=?').run(
    name ?? a.name,
    type ?? a.type,
    balance !== undefined ? Number(balance) : a.balance,
    currency ?? a.currency,
    a.id
  );
  res.json({ account: db.prepare('SELECT * FROM accounts WHERE id = ?').get(a.id) });
});

router.delete('/accounts/:id', authMiddleware, (req, res) => {
  const r = db.prepare('DELETE FROM accounts WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// ---------- Categories ----------
router.get('/categories', authMiddleware, (req, res) => {
  const categories = db.prepare('SELECT * FROM categories WHERE user_id = ? ORDER BY type, name').all(req.user.id);
  res.json({ categories });
});

router.post('/categories', authMiddleware, (req, res) => {
  const { name, type, color, icon } = req.body || {};
  if (!name || !type) return res.status(400).json({ error: 'Name and type required' });
  if (!['income', 'expense'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
  const r = db
    .prepare('INSERT INTO categories (user_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, name, type, color || '#a855f7', icon || 'tag');
  res.json({ category: db.prepare('SELECT * FROM categories WHERE id=?').get(r.lastInsertRowid) });
});

router.patch('/categories/:id', authMiddleware, (req, res) => {
  const c = db.prepare('SELECT * FROM categories WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!c) return res.status(404).json({ error: 'Not found' });
  const { name, type, color, icon } = req.body || {};
  db.prepare('UPDATE categories SET name=?, type=?, color=?, icon=? WHERE id=?').run(
    name ?? c.name, type ?? c.type, color ?? c.color, icon ?? c.icon, c.id
  );
  res.json({ category: db.prepare('SELECT * FROM categories WHERE id=?').get(c.id) });
});

router.delete('/categories/:id', authMiddleware, (req, res) => {
  const r = db.prepare('DELETE FROM categories WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// ---------- Transactions ----------
function recalcAccountBalance(accountId) {
  if (!accountId) return;
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END),0) as bal
       FROM transactions WHERE account_id = ?`
    )
    .get(accountId);
  const acc = db.prepare('SELECT balance FROM accounts WHERE id = ?').get(accountId);
  if (acc) {
    // Maintain initial balance separately would require a column; we treat current sum as the live balance
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(row.bal, accountId);
  }
}

router.get('/transactions', authMiddleware, (req, res) => {
  const { from, to, category_id, account_id, type, search, limit = 200 } = req.query;
  const conds = ['t.user_id = ?'];
  const params = [req.user.id];
  if (from) { conds.push('t.date >= ?'); params.push(from); }
  if (to) { conds.push('t.date <= ?'); params.push(to); }
  if (category_id) { conds.push('t.category_id = ?'); params.push(category_id); }
  if (account_id) { conds.push('t.account_id = ?'); params.push(account_id); }
  if (type) { conds.push('t.type = ?'); params.push(type); }
  if (search) { conds.push('t.description LIKE ?'); params.push('%' + search + '%'); }
  const rows = db
    .prepare(
      `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
              a.name AS account_name
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       WHERE ${conds.join(' AND ')}
       ORDER BY t.date DESC, t.id DESC
       LIMIT ?`
    )
    .all(...params, Number(limit));
  res.json({ transactions: rows });
});

router.post('/transactions', authMiddleware, (req, res) => {
  const { amount, type, description, date, category_id, account_id } = req.body || {};
  if (!amount || !type || !date) return res.status(400).json({ error: 'amount, type, date required' });
  if (!['income', 'expense'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
  const r = db
    .prepare(
      `INSERT INTO transactions (user_id, account_id, category_id, amount, type, description, date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      account_id || null,
      category_id || null,
      Math.abs(Number(amount)),
      type,
      description || '',
      date
    );
  if (account_id) recalcAccountBalance(account_id);
  const tx = db
    .prepare(
      `SELECT t.*, c.name AS category_name, c.color AS category_color, a.name AS account_name
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       WHERE t.id = ?`
    )
    .get(r.lastInsertRowid);
  res.json({ transaction: tx });
});

router.patch('/transactions/:id', authMiddleware, (req, res) => {
  const t = db.prepare('SELECT * FROM transactions WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!t) return res.status(404).json({ error: 'Not found' });
  const { amount, type, description, date, category_id, account_id } = req.body || {};
  db.prepare(
    `UPDATE transactions SET amount=?, type=?, description=?, date=?, category_id=?, account_id=? WHERE id=?`
  ).run(
    amount !== undefined ? Math.abs(Number(amount)) : t.amount,
    type ?? t.type,
    description ?? t.description,
    date ?? t.date,
    category_id !== undefined ? category_id : t.category_id,
    account_id !== undefined ? account_id : t.account_id,
    t.id
  );
  recalcAccountBalance(t.account_id);
  if (account_id && account_id !== t.account_id) recalcAccountBalance(account_id);
  res.json({ ok: true });
});

router.delete('/transactions/:id', authMiddleware, (req, res) => {
  const t = db.prepare('SELECT * FROM transactions WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!t) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM transactions WHERE id=?').run(t.id);
  recalcAccountBalance(t.account_id);
  res.json({ ok: true });
});

// ---------- Budgets ----------
router.get('/budgets', authMiddleware, (req, res) => {
  const budgets = db
    .prepare(
      `SELECT b.*, c.name AS category_name, c.color AS category_color
       FROM budgets b LEFT JOIN categories c ON c.id = b.category_id
       WHERE b.user_id = ? ORDER BY b.id`
    )
    .all(req.user.id);

  // compute spent amount this period
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const monthStart = `${year}-${month}-01`;
  const yearStart = `${year}-01-01`;

  const result = budgets.map((b) => {
    const start = b.period === 'yearly' ? yearStart : monthStart;
    const conds = ['user_id = ?', 'type = ?', 'date >= ?'];
    const params = [req.user.id, 'expense', start];
    if (b.category_id) { conds.push('category_id = ?'); params.push(b.category_id); }
    const row = db
      .prepare(`SELECT COALESCE(SUM(amount),0) as spent FROM transactions WHERE ${conds.join(' AND ')}`)
      .get(...params);
    return { ...b, spent: row.spent };
  });
  res.json({ budgets: result });
});

router.post('/budgets', authMiddleware, (req, res) => {
  const { name, amount, category_id, period } = req.body || {};
  if (!name || !amount) return res.status(400).json({ error: 'name, amount required' });
  const r = db
    .prepare('INSERT INTO budgets (user_id, name, amount, category_id, period) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, name, Number(amount), category_id || null, period || 'monthly');
  res.json({ budget: db.prepare('SELECT * FROM budgets WHERE id=?').get(r.lastInsertRowid) });
});

router.patch('/budgets/:id', authMiddleware, (req, res) => {
  const b = db.prepare('SELECT * FROM budgets WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!b) return res.status(404).json({ error: 'Not found' });
  const { name, amount, category_id, period } = req.body || {};
  db.prepare('UPDATE budgets SET name=?, amount=?, category_id=?, period=? WHERE id=?').run(
    name ?? b.name,
    amount !== undefined ? Number(amount) : b.amount,
    category_id !== undefined ? category_id : b.category_id,
    period ?? b.period,
    b.id
  );
  res.json({ budget: db.prepare('SELECT * FROM budgets WHERE id=?').get(b.id) });
});

router.delete('/budgets/:id', authMiddleware, (req, res) => {
  const r = db.prepare('DELETE FROM budgets WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// ---------- Reports / Stats ----------
router.get('/stats/overview', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const monthStart = `${year}-${month}-01`;

  const totals = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) as income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as expense
       FROM transactions WHERE user_id=? AND date >= ?`
    )
    .get(userId, monthStart);

  const allTime = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) as income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as expense
       FROM transactions WHERE user_id=?`
    )
    .get(userId);

  const totalBalance = (allTime.income || 0) - (allTime.expense || 0);

  const accounts = db.prepare('SELECT * FROM accounts WHERE user_id=?').all(userId);

  res.json({
    monthIncome: totals.income,
    monthExpense: totals.expense,
    monthNet: (totals.income || 0) - (totals.expense || 0),
    totalBalance,
    accounts,
  });
});

router.get('/stats/by-category', authMiddleware, (req, res) => {
  const { from, to, type = 'expense' } = req.query;
  const conds = ['t.user_id = ?', 't.type = ?'];
  const params = [req.user.id, type];
  if (from) { conds.push('t.date >= ?'); params.push(from); }
  if (to) { conds.push('t.date <= ?'); params.push(to); }
  const rows = db
    .prepare(
      `SELECT c.id as category_id, COALESCE(c.name,'Uncategorized') as name,
              COALESCE(c.color,'#6b7280') as color,
              SUM(t.amount) as total
       FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
       WHERE ${conds.join(' AND ')}
       GROUP BY c.id
       ORDER BY total DESC`
    )
    .all(...params);
  res.json({ categories: rows });
});

router.get('/stats/monthly', authMiddleware, (req, res) => {
  const months = Number(req.query.months) || 6;
  const rows = db
    .prepare(
      `SELECT strftime('%Y-%m', date) as month,
              SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income,
              SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
       FROM transactions
       WHERE user_id = ?
       GROUP BY month
       ORDER BY month DESC
       LIMIT ?`
    )
    .all(req.user.id, months);
  res.json({ monthly: rows.reverse() });
});

// ---------- Export ----------
router.get('/export/csv', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT t.date, t.type, t.amount, t.description,
              c.name as category, a.name as account
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
       WHERE t.user_id=?
       ORDER BY t.date DESC`
    )
    .all(req.user.id);
  const header = 'Date,Type,Amount,Description,Category,Account\n';
  const escape = (v) => {
    if (v == null) return '';
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const csv =
    header +
    rows
      .map((r) => [r.date, r.type, r.amount, r.description, r.category, r.account].map(escape).join(','))
      .join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
  res.send(csv);
});

export default router;
