import { useEffect, useState } from 'react';
import { api, formatMoney, formatDate, todayISO } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [overview, setOverview] = useState(null);
  const [recent, setRecent] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [byCat, setByCat] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [showAdd, setShowAdd] = useState(false);

  async function load() {
    try {
      const [o, t, m, b, cat] = await Promise.all([
        api('/stats/overview'),
        api('/transactions?limit=8'),
        api('/stats/monthly?months=6'),
        api('/budgets'),
        api('/stats/by-category?type=expense'),
      ]);
      setOverview(o);
      setRecent(t.transactions);
      setMonthly(m.monthly);
      setBudgets(b.budgets);
      setByCat(cat.categories);
    } catch (e) {
      toast.push(e.message, 'error');
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      {/* Header CTA */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Dashboard</h2>
          <p className="text-neutral-400">A snapshot of your finances</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary" aria-label="Add transaction">
          <Icon name="plus" className="w-4 h-4" /> Add Transaction
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Balance" value={formatMoney(overview?.totalBalance || 0, user?.currency)} icon="wallet" accent="bg-gradient-purple" />
        <StatCard label="Income (this month)" value={formatMoney(overview?.monthIncome || 0, user?.currency)} icon="trending-up" accent="bg-emerald-600" />
        <StatCard label="Expenses (this month)" value={formatMoney(overview?.monthExpense || 0, user?.currency)} icon="trending-down" accent="bg-red-600" />
        <StatCard label="Net (this month)" value={formatMoney(overview?.monthNet || 0, user?.currency)} icon="dollar" accent="bg-sky-600" />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card lg:col-span-2">
          <h3 className="font-semibold mb-2">Income vs Expenses</h3>
          <p className="text-sm text-neutral-400 mb-4">Last 6 months</p>
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={monthly}>
                <CartesianGrid stroke="#1f1f1f" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip contentStyle={{ background: '#111', border: '1px solid #2a2a2a' }} />
                <Legend />
                <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-2">Spending by Category</h3>
          <p className="text-sm text-neutral-400 mb-4">All time</p>
          <div className="h-64">
            {byCat.length === 0 ? (
              <Empty msg="No expenses yet" />
            ) : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={byCat} dataKey="total" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {byCat.map((c, i) => <Cell key={i} fill={c.color || '#a855f7'} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#111', border: '1px solid #2a2a2a' }} formatter={(v) => formatMoney(v, user?.currency)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Recent transactions */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Recent Transactions</h3>
            <Link to="/transactions" className="text-sm text-purple-400 hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? (
            <Empty msg="No transactions yet. Add your first one!" />
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((t) => (
                <li key={t.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg grid place-items-center" style={{ background: (t.category_color || '#374151') + '33', color: t.category_color || '#a3a3a3' }}>
                      <Icon name="tag" className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate">{t.description || t.category_name || 'Transaction'}</p>
                      <p className="text-xs text-neutral-400">{t.category_name || 'Uncategorized'} · {formatDate(t.date)}</p>
                    </div>
                  </div>
                  <div className={`font-medium ${t.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount, user?.currency)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Budgets summary */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Budgets</h3>
            <Link to="/budgets" className="text-sm text-purple-400 hover:underline">Manage</Link>
          </div>
          {budgets.length === 0 ? (
            <Empty msg="No budgets yet." />
          ) : (
            <ul className="space-y-3">
              {budgets.slice(0, 5).map((b) => {
                const pct = Math.min(100, Math.round((b.spent / b.amount) * 100));
                const over = b.spent > b.amount;
                return (
                  <li key={b.id}>
                    <div className="flex justify-between text-sm">
                      <span>{b.name}</span>
                      <span className={over ? 'text-red-400' : 'text-neutral-400'}>
                        {formatMoney(b.spent, user?.currency)} / {formatMoney(b.amount, user?.currency)}
                      </span>
                    </div>
                    <div className="h-2 bg-neutral-800 rounded mt-2 overflow-hidden">
                      <div className={`h-full ${over ? 'bg-red-500' : 'bg-purple-500'}`} style={{ width: pct + '%' }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <AddTransactionModal open={showAdd} onClose={() => setShowAdd(false)} onSaved={load} />
    </div>
  );
}

function StatCard({ label, value, icon, accent }) {
  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-neutral-400">{label}</p>
          <p className="text-2xl font-bold mt-2">{value}</p>
        </div>
        <span className={`w-10 h-10 rounded-lg grid place-items-center ${accent}`}>
          <Icon name={icon} className="w-5 h-5" />
        </span>
      </div>
    </div>
  );
}

function Empty({ msg }) {
  return <div className="h-full grid place-items-center text-neutral-500 text-sm py-10">{msg}</div>;
}

export function AddTransactionModal({ open, onClose, onSaved, initial }) {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(() => initial || {
    type: 'expense', amount: '', description: '', date: todayISO(), category_id: '', account_id: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    Promise.all([api('/categories'), api('/accounts')]).then(([c, a]) => {
      setCategories(c.categories);
      setAccounts(a.accounts);
      if (initial) setForm(initial);
      else setForm({ type: 'expense', amount: '', description: '', date: todayISO(), category_id: '', account_id: a.accounts[0]?.id || '' });
    });
  }, [open, initial]);

  const filteredCats = categories.filter((c) => c.type === form.type);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        amount: Number(form.amount),
        date: form.date,
        description: form.description,
        category_id: form.category_id ? Number(form.category_id) : null,
        account_id: form.account_id ? Number(form.account_id) : null,
      };
      if (initial?.id) await api(`/transactions/${initial.id}`, { method: 'PATCH', body: payload });
      else await api('/transactions', { method: 'POST', body: payload });
      toast.push('Transaction saved', 'success');
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.push(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Transaction' : 'Add Transaction'}
      footer={<>
        <button onClick={onClose} className="btn-secondary">Cancel</button>
        <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
      </>}
    >
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {['expense','income'].map((t) => (
            <button type="button" key={t}
              className={`btn ${form.type===t ? (t==='income'?'bg-emerald-600 text-white':'bg-red-600 text-white') : 'bg-neutral-900 border border-neutral-700'}`}
              onClick={()=>setForm(f=>({...f,type:t,category_id:''}))}>
              {t.charAt(0).toUpperCase()+t.slice(1)}
            </button>
          ))}
        </div>
        <div>
          <label className="label">Amount</label>
          <input className="input" type="number" min="0" step="0.01" required
            value={form.amount} onChange={(e)=>setForm(f=>({...f,amount:e.target.value}))} />
        </div>
        <div>
          <label className="label">Date</label>
          <input className="input" type="date" required
            value={form.date} onChange={(e)=>setForm(f=>({...f,date:e.target.value}))} />
        </div>
        <div>
          <label className="label">Description</label>
          <input className="input" placeholder="e.g. Coffee at the corner shop"
            value={form.description} onChange={(e)=>setForm(f=>({...f,description:e.target.value}))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category_id || ''} onChange={(e)=>setForm(f=>({...f,category_id:e.target.value}))}>
              <option value="">Uncategorized</option>
              {filteredCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Account</label>
            <select className="input" value={form.account_id || ''} onChange={(e)=>setForm(f=>({...f,account_id:e.target.value}))}>
              <option value="">None</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
