import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { AppShell } from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Transactions from './pages/Transactions.jsx';
import Budgets from './pages/Budgets.jsx';
import Categories from './pages/Categories.jsx';
import Accounts from './pages/Accounts.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';
import Info from './pages/Info.jsx';

function Loading() {
  return <div className="min-h-screen grid place-items-center text-neutral-400">Loading…</div>;
}

function Private({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading/>;
  if (!user) return <Navigate to="/login" replace/>;
  return <AppShell>{children}</AppShell>;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading/>;
  if (user) return <Navigate to="/dashboard" replace/>;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Landing/>} />
            <Route path="/login" element={<PublicOnly><Login/></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><Register/></PublicOnly>} />
            <Route path="/info/:slug" element={<Info/>} />
            <Route path="/dashboard" element={<Private><Dashboard/></Private>} />
            <Route path="/transactions" element={<Private><Transactions/></Private>} />
            <Route path="/budgets" element={<Private><Budgets/></Private>} />
            <Route path="/categories" element={<Private><Categories/></Private>} />
            <Route path="/accounts" element={<Private><Accounts/></Private>} />
            <Route path="/reports" element={<Private><Reports/></Private>} />
            <Route path="/settings" element={<Private><Settings/></Private>} />
            <Route path="*" element={<Navigate to="/" replace/>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
