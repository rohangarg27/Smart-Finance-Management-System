import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../components/Toast.jsx';

export default function Settings() {
  const { user, updateMe } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user?.name || '', currency: user?.currency || 'USD' });
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMe(form);
      toast.push('Profile updated', 'success');
    } catch (e) { toast.push(e.message, 'error'); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-neutral-400">Manage your profile and preferences</p>
      </div>

      <form onSubmit={save} className="card space-y-4">
        <h3 className="font-semibold">Profile</h3>
        <div>
          <label className="label">Email</label>
          <input className="input opacity-70" value={user?.email || ''} disabled/>
        </div>
        <div>
          <label className="label">Name</label>
          <input className="input" value={form.name} onChange={(e)=>setForm(f=>({...f,name:e.target.value}))} required/>
        </div>
        <div>
          <label className="label">Default currency</label>
          <select className="input" value={form.currency} onChange={(e)=>setForm(f=>({...f,currency:e.target.value}))}>
            {['USD','EUR','GBP','JPY','INR','CAD','AUD','CNY','BRL','MXN'].map((c)=> <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      </form>
    </div>
  );
}
