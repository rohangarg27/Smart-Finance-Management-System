import { useEffect, useState } from 'react';
import { api, formatMoney } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../components/Toast.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';

const TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'checking', label: 'Checking' },
  { value: 'savings', label: 'Savings' },
  { value: 'credit', label: 'Credit Card' },
  { value: 'investment', label: 'Investment' },
];

export default function Accounts() {
  const { user } = useAuth();
  const toast = useToast();
  const [accounts, setAccounts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);

  async function load() {
    try { const { accounts } = await api('/accounts'); setAccounts(accounts); }
    catch (e) { toast.push(e.message, 'error'); }
  }
  useEffect(() => { load(); }, []);

  async function doDelete() {
    try { await api(`/accounts/${confirmDel.id}`, { method: 'DELETE' }); toast.push('Deleted','success'); setConfirmDel(null); load(); }
    catch (e) { toast.push(e.message, 'error'); }
  }

  const total = accounts.reduce((s, a) => s + (a.balance || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Accounts</h2>
          <p className="text-neutral-400">Total across accounts: {formatMoney(total, user?.currency)}</p>
        </div>
        <button className="btn-primary" onClick={()=>setShowAdd(true)} aria-label="Add account">
          <Icon name="plus" className="w-4 h-4"/> Add Account
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="card text-center py-16 text-neutral-400">
          <Icon name="wallet" className="w-10 h-10 mx-auto mb-3 text-neutral-600"/>
          <p>No accounts yet. Add a checking, savings or credit account to get started.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((a) => (
            <div key={a.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-neutral-400">{a.type}</p>
                  <h3 className="font-semibold mt-1">{a.name}</h3>
                </div>
                <div className="flex">
                  <button onClick={()=>setEditing(a)} className="p-1 hover:bg-white/10 rounded" aria-label="Edit"><Icon name="edit" className="w-4 h-4"/></button>
                  <button onClick={()=>setConfirmDel(a)} className="p-1 hover:bg-white/10 rounded text-red-400" aria-label="Delete"><Icon name="trash" className="w-4 h-4"/></button>
                </div>
              </div>
              <p className={`text-2xl font-bold mt-4 ${a.balance < 0 ? 'text-red-400' : ''}`}>{formatMoney(a.balance, a.currency || user?.currency)}</p>
            </div>
          ))}
        </div>
      )}

      <AccountModal open={showAdd} onClose={()=>setShowAdd(false)} onSaved={load}/>
      <AccountModal open={!!editing} onClose={()=>setEditing(null)} onSaved={load} initial={editing}/>

      <Modal open={!!confirmDel} onClose={()=>setConfirmDel(null)} title="Delete account?" size="sm"
        footer={<>
          <button className="btn-secondary" onClick={()=>setConfirmDel(null)}>Cancel</button>
          <button className="btn-danger" onClick={doDelete}>Delete</button>
        </>}>
        <p className="text-neutral-300">Linked transactions will remain but lose their account link.</p>
      </Modal>
    </div>
  );
}

function AccountModal({ open, onClose, onSaved, initial }) {
  const toast = useToast();
  const [form, setForm] = useState({ name:'', type:'checking', balance: 0, currency: 'USD' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setForm(initial ? { name: initial.name, type: initial.type, balance: initial.balance, currency: initial.currency || 'USD' } : { name:'', type:'checking', balance:0, currency:'USD' });
  }, [open, initial]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, balance: Number(form.balance) };
      if (initial?.id) await api(`/accounts/${initial.id}`, { method: 'PATCH', body: payload });
      else await api('/accounts', { method: 'POST', body: payload });
      toast.push('Saved', 'success');
      onSaved?.(); onClose?.();
    } catch (e) { toast.push(e.message, 'error'); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Account' : 'New Account'}
      footer={<>
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </>}>
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className="label">Name</label>
          <input className="input" required value={form.name} onChange={(e)=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Chase Checking"/>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={(e)=>setForm(f=>({...f,type:e.target.value}))}>
              {TYPES.map((t)=> <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Currency</label>
            <select className="input" value={form.currency} onChange={(e)=>setForm(f=>({...f,currency:e.target.value}))}>
              {['USD','EUR','GBP','JPY','INR','CAD','AUD','CNY'].map((c)=> <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Starting balance</label>
          <input type="number" step="0.01" className="input" value={form.balance} onChange={(e)=>setForm(f=>({...f,balance:e.target.value}))}/>
          <p className="text-xs text-neutral-500 mt-1">The balance is automatically updated as you add transactions.</p>
        </div>
      </form>
    </Modal>
  );
}
