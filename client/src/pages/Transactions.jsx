import { useEffect, useMemo, useState } from 'react';
import { api, formatMoney, formatDate } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../components/Toast.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import { AddTransactionModal } from './Dashboard.jsx';

export default function Transactions() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ search: '', type: '', category_id: '' });
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);

  async function load() {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.type) params.set('type', filters.type);
    if (filters.category_id) params.set('category_id', filters.category_id);
    const [t, c] = await Promise.all([api('/transactions?' + params), api('/categories')]);
    setItems(t.transactions);
    setCategories(c.categories);
  }

  useEffect(() => { load().catch((e) => toast.push(e.message, 'error')); }, [filters]);

  async function doDelete() {
    try {
      await api(`/transactions/${confirmDel.id}`, { method: 'DELETE' });
      toast.push('Deleted', 'success');
      setConfirmDel(null);
      load();
    } catch (e) {
      toast.push(e.message, 'error');
    }
  }

  async function exportCSV() {
    try {
      const res = await fetch('/api/export/csv', {
        credentials: 'include',
        headers: { Authorization: `Bearer ${localStorage.getItem('ft_token') || ''}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'transactions.csv'; a.click();
      URL.revokeObjectURL(url);
      toast.push('Exported', 'success');
    } catch (e) { toast.push(e.message, 'error'); }
  }

  const total = useMemo(() => items.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0), [items]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Transactions</h2>
          <p className="text-neutral-400">{items.length} items · Net {formatMoney(total, user?.currency)}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={exportCSV} aria-label="Export CSV">
            <Icon name="download" className="w-4 h-4" /> Export
          </button>
          <button className="btn-primary" onClick={() => setShowAdd(true)} aria-label="Add transaction">
            <Icon name="plus" className="w-4 h-4" /> Add
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card grid sm:grid-cols-4 gap-3">
        <div className="relative">
          <Icon name="search" className="w-4 h-4 absolute top-1/2 -translate-y-1/2 left-3 text-neutral-500" />
          <input className="input pl-9" placeholder="Search description"
            value={filters.search} onChange={(e)=>setFilters(f=>({...f,search:e.target.value}))} />
        </div>
        <select className="input" value={filters.type} onChange={(e)=>setFilters(f=>({...f,type:e.target.value}))}>
          <option value="">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select className="input" value={filters.category_id} onChange={(e)=>setFilters(f=>({...f,category_id:e.target.value}))}>
          <option value="">All Categories</option>
          {categories.map((c)=> <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn-secondary" onClick={()=>setFilters({search:'',type:'',category_id:''})}>Clear</button>
      </div>

      {/* List */}
      <div className="card p-0 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-10 text-center text-neutral-500">No transactions match your filters.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-400 border-b border-border">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Description</th>
                <th className="p-3">Category</th>
                <th className="p-3">Account</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((t)=>(
                <tr key={t.id} className="border-b border-border/60 hover:bg-white/5">
                  <td className="p-3 whitespace-nowrap">{formatDate(t.date)}</td>
                  <td className="p-3">{t.description || <span className="text-neutral-500">—</span>}</td>
                  <td className="p-3">
                    {t.category_name ? (
                      <span className="pill" style={{background:(t.category_color||'#6b7280')+'33',color:t.category_color||'#a3a3a3'}}>{t.category_name}</span>
                    ) : <span className="text-neutral-500">—</span>}
                  </td>
                  <td className="p-3">{t.account_name || <span className="text-neutral-500">—</span>}</td>
                  <td className={`p-3 text-right font-medium ${t.type==='income'?'text-emerald-400':'text-red-400'}`}>
                    {t.type==='income'?'+':'-'}{formatMoney(t.amount, user?.currency)}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button onClick={()=>setEditing(t)} className="p-1 hover:bg-white/10 rounded" aria-label="Edit"><Icon name="edit" className="w-4 h-4"/></button>
                    <button onClick={()=>setConfirmDel(t)} className="p-1 hover:bg-white/10 rounded text-red-400" aria-label="Delete"><Icon name="trash" className="w-4 h-4"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <AddTransactionModal open={showAdd} onClose={()=>setShowAdd(false)} onSaved={load} />
      <AddTransactionModal open={!!editing} onClose={()=>setEditing(null)} onSaved={load} initial={editing ? {
        id: editing.id, type: editing.type, amount: editing.amount, description: editing.description||'',
        date: editing.date, category_id: editing.category_id||'', account_id: editing.account_id||'',
      } : null}/>

      <Modal open={!!confirmDel} onClose={()=>setConfirmDel(null)} title="Delete transaction?" size="sm"
        footer={<>
          <button className="btn-secondary" onClick={()=>setConfirmDel(null)}>Cancel</button>
          <button className="btn-danger" onClick={doDelete}>Delete</button>
        </>}>
        <p className="text-neutral-300">This action cannot be undone.</p>
      </Modal>
    </div>
  );
}
