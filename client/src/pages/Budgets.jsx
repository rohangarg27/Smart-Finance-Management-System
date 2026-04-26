import { useEffect, useState } from 'react';
import { api, formatMoney } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../components/Toast.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';

export default function Budgets() {
  const { user } = useAuth();
  const toast = useToast();
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);

  async function load() {
    try {
      const [b, c] = await Promise.all([api('/budgets'), api('/categories')]);
      setBudgets(b.budgets);
      setCategories(c.categories);
    } catch (e) { toast.push(e.message, 'error'); }
  }
  useEffect(() => { load(); }, []);

  async function doDelete() {
    try {
      await api(`/budgets/${confirmDel.id}`, { method: 'DELETE' });
      toast.push('Deleted', 'success');
      setConfirmDel(null);
      load();
    } catch (e) { toast.push(e.message, 'error'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Budgets</h2>
          <p className="text-neutral-400">Track and stay on top of your spending limits</p>
        </div>
        <button className="btn-primary" onClick={()=>setShowAdd(true)} aria-label="Add budget">
          <Icon name="plus" className="w-4 h-4"/> Add Budget
        </button>
      </div>

      {budgets.length === 0 ? (
        <div className="card text-center py-16 text-neutral-400">
          <Icon name="target" className="w-10 h-10 mx-auto mb-3 text-neutral-600" />
          <p>No budgets yet. Create one to start tracking spending limits.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {budgets.map((b) => {
            const pct = Math.min(100, Math.round((b.spent / b.amount) * 100));
            const over = b.spent > b.amount;
            const remaining = b.amount - b.spent;
            return (
              <div key={b.id} className="card">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{b.name}</h3>
                    <p className="text-xs text-neutral-400">{b.category_name || 'All categories'} · {b.period}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={()=>setEditing(b)} className="p-1 hover:bg-white/10 rounded" aria-label="Edit"><Icon name="edit" className="w-4 h-4"/></button>
                    <button onClick={()=>setConfirmDel(b)} className="p-1 hover:bg-white/10 rounded text-red-400" aria-label="Delete"><Icon name="trash" className="w-4 h-4"/></button>
                  </div>
                </div>
                <div className="flex justify-between text-sm mt-4">
                  <span className={over ? 'text-red-400' : 'text-neutral-300'}>{formatMoney(b.spent, user?.currency)} spent</span>
                  <span className="text-neutral-400">of {formatMoney(b.amount, user?.currency)}</span>
                </div>
                <div className="h-2 bg-neutral-800 rounded mt-2 overflow-hidden">
                  <div className={`h-full ${over ? 'bg-red-500' : pct > 80 ? 'bg-yellow-500' : 'bg-purple-500'}`} style={{width: pct+'%'}}/>
                </div>
                <p className={`text-xs mt-2 ${over ? 'text-red-400' : 'text-neutral-400'}`}>
                  {over ? `Over by ${formatMoney(b.spent - b.amount, user?.currency)}` : `${formatMoney(remaining, user?.currency)} remaining`}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <BudgetModal open={showAdd} onClose={()=>setShowAdd(false)} onSaved={load} categories={categories} />
      <BudgetModal open={!!editing} onClose={()=>setEditing(null)} onSaved={load} categories={categories} initial={editing}/>

      <Modal open={!!confirmDel} onClose={()=>setConfirmDel(null)} title="Delete budget?" size="sm"
        footer={<>
          <button className="btn-secondary" onClick={()=>setConfirmDel(null)}>Cancel</button>
          <button className="btn-danger" onClick={doDelete}>Delete</button>
        </>}>
        <p className="text-neutral-300">This action cannot be undone.</p>
      </Modal>
    </div>
  );
}

function BudgetModal({ open, onClose, onSaved, categories, initial }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', amount: '', period: 'monthly', category_id: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(initial ? {
        name: initial.name, amount: initial.amount, period: initial.period, category_id: initial.category_id || '',
      } : { name: '', amount: '', period: 'monthly', category_id: '' });
    }
  }, [open, initial]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        amount: Number(form.amount),
        period: form.period,
        category_id: form.category_id ? Number(form.category_id) : null,
      };
      if (initial?.id) await api(`/budgets/${initial.id}`, { method: 'PATCH', body: payload });
      else await api('/budgets', { method: 'POST', body: payload });
      toast.push('Budget saved', 'success');
      onSaved?.(); onClose?.();
    } catch (err) { toast.push(err.message, 'error'); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Budget' : 'New Budget'}
      footer={<>
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </>}>
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className="label">Name</label>
          <input className="input" required value={form.name} onChange={(e)=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Monthly Groceries"/>
        </div>
        <div>
          <label className="label">Amount</label>
          <input type="number" min="0" step="0.01" className="input" required value={form.amount} onChange={(e)=>setForm(f=>({...f,amount:e.target.value}))}/>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Period</label>
            <select className="input" value={form.period} onChange={(e)=>setForm(f=>({...f,period:e.target.value}))}>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category_id} onChange={(e)=>setForm(f=>({...f,category_id:e.target.value}))}>
              <option value="">All Expenses</option>
              {categories.filter(c=>c.type==='expense').map((c)=> <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
