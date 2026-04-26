import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';

const COLORS = ['#a855f7','#10b981','#ef4444','#f59e0b','#3b82f6','#06b6d4','#ec4899','#14b8a6','#f97316','#22c55e'];

export default function Categories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);

  async function load() {
    try { const { categories } = await api('/categories'); setCategories(categories); }
    catch (e) { toast.push(e.message, 'error'); }
  }
  useEffect(() => { load(); }, []);

  async function doDelete() {
    try {
      await api(`/categories/${confirmDel.id}`, { method: 'DELETE' });
      toast.push('Deleted', 'success');
      setConfirmDel(null);
      load();
    } catch (e) { toast.push(e.message, 'error'); }
  }

  const grouped = { income: categories.filter(c=>c.type==='income'), expense: categories.filter(c=>c.type==='expense') };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Categories</h2>
          <p className="text-neutral-400">Organize your transactions by category</p>
        </div>
        <button className="btn-primary" onClick={()=>setShowAdd(true)} aria-label="Add category">
          <Icon name="plus" className="w-4 h-4"/> Add Category
        </button>
      </div>

      {['expense','income'].map((type) => (
        <div key={type} className="card">
          <h3 className="font-semibold mb-3 capitalize">{type} categories ({grouped[type].length})</h3>
          {grouped[type].length === 0 ? (
            <p className="text-neutral-500 text-sm py-4">None yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
              {grouped[type].map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-neutral-950">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg grid place-items-center" style={{background: c.color+'33', color: c.color}}>
                      <Icon name="tag" className="w-4 h-4"/>
                    </span>
                    <span className="truncate">{c.name}</span>
                  </div>
                  <div className="flex">
                    <button onClick={()=>setEditing(c)} className="p-1 hover:bg-white/10 rounded" aria-label="Edit"><Icon name="edit" className="w-4 h-4"/></button>
                    <button onClick={()=>setConfirmDel(c)} className="p-1 hover:bg-white/10 rounded text-red-400" aria-label="Delete"><Icon name="trash" className="w-4 h-4"/></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      <CategoryModal open={showAdd} onClose={()=>setShowAdd(false)} onSaved={load}/>
      <CategoryModal open={!!editing} onClose={()=>setEditing(null)} onSaved={load} initial={editing}/>

      <Modal open={!!confirmDel} onClose={()=>setConfirmDel(null)} title="Delete category?" size="sm"
        footer={<>
          <button className="btn-secondary" onClick={()=>setConfirmDel(null)}>Cancel</button>
          <button className="btn-danger" onClick={doDelete}>Delete</button>
        </>}>
        <p className="text-neutral-300">Linked transactions will become uncategorized.</p>
      </Modal>
    </div>
  );
}

function CategoryModal({ open, onClose, onSaved, initial }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', type: 'expense', color: '#a855f7' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setForm(initial ? { name: initial.name, type: initial.type, color: initial.color } : { name:'', type:'expense', color:'#a855f7' });
  }, [open, initial]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (initial?.id) await api(`/categories/${initial.id}`, { method: 'PATCH', body: form });
      else await api('/categories', { method: 'POST', body: form });
      toast.push('Saved', 'success');
      onSaved?.(); onClose?.();
    } catch (e) { toast.push(e.message, 'error'); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Category' : 'New Category'}
      footer={<>
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </>}>
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className="label">Name</label>
          <input className="input" required value={form.name} onChange={(e)=>setForm(f=>({...f,name:e.target.value}))}/>
        </div>
        <div>
          <label className="label">Type</label>
          <select className="input" value={form.type} onChange={(e)=>setForm(f=>({...f,type:e.target.value}))}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>
        <div>
          <label className="label">Color</label>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button type="button" key={c} onClick={()=>setForm(f=>({...f,color:c}))}
                className={`w-8 h-8 rounded-full border-2 ${form.color===c?'border-white':'border-transparent'}`} style={{background:c}} aria-label={`Color ${c}`}/>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
