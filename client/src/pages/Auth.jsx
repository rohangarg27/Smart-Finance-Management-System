import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../components/Toast.jsx';
import Icon from '../components/Icon.jsx';

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.push('Welcome back!', 'success');
      nav('/dashboard');
    } catch (err) {
      toast.push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return <AuthLayout title="Welcome back" subtitle="Sign in to your account">
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Email" type="email" required value={form.email} onChange={(v)=>setForm(f=>({...f,email:v}))} />
      <Field label="Password" type="password" required value={form.password} onChange={(v)=>setForm(f=>({...f,password:v}))} />
      <button disabled={loading} className="btn-primary w-full">
        {loading ? 'Signing in…' : <>Sign In <Icon name="arrow-right" className="w-4 h-4" /></>}
      </button>
    </form>
    <p className="text-center text-sm text-neutral-400 mt-6">
      No account? <Link to="/register" className="text-purple-400 hover:underline">Create one</Link>
    </p>
  </AuthLayout>;
}

export function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form.email, form.name, form.password);
      toast.push('Account created!', 'success');
      nav('/dashboard');
    } catch (err) {
      toast.push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return <AuthLayout title="Create your account" subtitle="Start tracking in seconds — free forever">
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Name" required value={form.name} onChange={(v)=>setForm(f=>({...f,name:v}))} />
      <Field label="Email" type="email" required value={form.email} onChange={(v)=>setForm(f=>({...f,email:v}))} />
      <Field label="Password" type="password" required minLength={6} value={form.password} onChange={(v)=>setForm(f=>({...f,password:v}))} hint="At least 6 characters" />
      <button disabled={loading} className="btn-primary w-full">
        {loading ? 'Creating…' : <>Create Account <Icon name="arrow-right" className="w-4 h-4" /></>}
      </button>
    </form>
    <p className="text-center text-sm text-neutral-400 mt-6">
      Already have an account? <Link to="/login" className="text-purple-400 hover:underline">Sign in</Link>
    </p>
  </AuthLayout>;
}

function Field({ label, type='text', value, onChange, required, minLength, hint }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="input"
        type={type}
        value={value}
        required={required}
        minLength={minLength}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={type === 'password' ? 'current-password' : 'on'}
      />
      {hint && <p className="text-xs text-neutral-500 mt-1">{hint}</p>}
    </div>
  );
}

function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid place-items-center px-4 bg-bg">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 font-bold text-xl mb-8">
          <span className="w-9 h-9 rounded-lg bg-white/10 grid place-items-center">
            <Icon name="wallet" className="w-5 h-5" />
          </span>
          FinanceTracker
        </Link>
        <div className="card">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-neutral-400 mt-1">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
