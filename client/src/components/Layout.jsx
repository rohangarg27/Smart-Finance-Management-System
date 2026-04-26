import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import Icon from './Icon.jsx';
import { useState } from 'react';

export function PublicHeader() {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur border-b border-border">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <span className="w-9 h-9 rounded-lg bg-white/10 grid place-items-center">
            <Icon name="wallet" className="w-5 h-5" />
          </span>
          FinanceTracker
        </Link>
        <nav className="flex items-center gap-3">
          <button onClick={() => navigate('/login')} className="btn-ghost px-3" aria-label="Login">Login</button>
          <button onClick={() => navigate('/register')} className="btn-primary" aria-label="Get Started">
            Get Started
          </button>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-black border-t border-border mt-16">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        {[
          { title: 'Product', items: ['Features', 'Pricing', 'Security'] },
          { title: 'Company', items: ['About', 'Blog', 'Careers'] },
          { title: 'Support', items: ['Help Center', 'Contact', 'FAQ'] },
          { title: 'Legal', items: ['Privacy', 'Terms', 'Cookies'] },
        ].map((col) => (
          <div key={col.title}>
            <h3 className="font-semibold mb-3">{col.title}</h3>
            <ul className="space-y-2 text-neutral-400">
              {col.items.map((it) => (
                <li key={it}>
                  <Link to={`/info/${it.toLowerCase().replace(/\s+/g, '-')}`} className="hover:text-white">
                    {it}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between text-sm text-neutral-400">
          <Link to="/" className="flex items-center gap-2 text-white">
            <Icon name="wallet" className="w-4 h-4" /> FinanceTracker
          </Link>
          <span>© {new Date().getFullYear()} FinanceTracker. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: 'home' },
    { to: '/transactions', label: 'Transactions', icon: 'list' },
    { to: '/budgets', label: 'Budgets', icon: 'target' },
    { to: '/categories', label: 'Categories', icon: 'tag' },
    { to: '/accounts', label: 'Accounts', icon: 'wallet' },
    { to: '/reports', label: 'Reports', icon: 'bar-chart' },
    { to: '/settings', label: 'Settings', icon: 'settings' },
  ];

  return (
    <div className="min-h-screen flex bg-bg">
      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 w-64 bg-black border-r border-border z-40 transform
                          ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform`}>
        <div className="h-16 flex items-center justify-between px-5 border-b border-border">
          <Link to="/dashboard" className="flex items-center gap-2 font-bold">
            <span className="w-8 h-8 rounded-lg bg-white/10 grid place-items-center">
              <Icon name="wallet" className="w-4 h-4" />
            </span>
            FinanceTracker
          </Link>
          <button className="lg:hidden p-1" onClick={() => setOpen(false)} aria-label="Close menu">
            <Icon name="x" />
          </button>
        </div>
        <nav className="p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg transition ${
                  isActive ? 'bg-purple-600/20 text-purple-300' : 'text-neutral-300 hover:bg-white/5'
                }`
              }
            >
              <Icon name={item.icon} className="w-5 h-5" /> {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border">
          <div className="text-sm text-neutral-400 mb-2 truncate">{user?.email}</div>
          <button onClick={logout} className="btn-secondary w-full" aria-label="Log out">
            <Icon name="log-out" className="w-4 h-4" /> Log out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 lg:ml-0 min-w-0">
        <header className="sticky top-0 z-30 bg-bg/80 backdrop-blur border-b border-border h-16 flex items-center justify-between px-4 lg:px-8">
          <button className="lg:hidden p-2" onClick={() => setOpen(true)} aria-label="Open menu">
            <Icon name="menu" />
          </button>
          <h1 className="text-lg font-semibold">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <div />
        </header>
        <main className="p-4 lg:p-8 max-w-7xl mx-auto">{children}</main>
      </div>
    </div>
  );
}
