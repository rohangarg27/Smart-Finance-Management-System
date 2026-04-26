import { Link, useNavigate } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';

const features = [
  { icon: 'pie-chart', title: 'Smart Analytics', desc: 'Visualize your spending with beautiful charts and insights' },
  { icon: 'target',    title: 'Budget Goals',     desc: 'Set and track budgets to meet your financial targets' },
  { icon: 'bell',      title: 'Smart Alerts',     desc: 'Get notified when you approach budget limits' },
  { icon: 'shield',    title: 'Secure & Private', desc: 'Your financial data is encrypted and protected' },
  { icon: 'bar-chart', title: 'Reports & Trends', desc: 'Track your financial trends over time' },
  { icon: 'mobile',    title: 'Mobile Ready',     desc: 'Access your finances anywhere, anytime' },
];

const benefits = [
  'Track unlimited transactions',
  'Create custom budgets',
  'Detailed financial reports',
  'Multi-currency support',
  'Export your data anytime',
  'No hidden fees',
];

const stats = [
  { v: '10k+', l: 'Active Users' },
  { v: '$2M+', l: 'Money Tracked' },
  { v: '4.9★', l: 'User Rating' },
  { v: '24/7', l: 'Support' },
];

export default function Landing() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col bg-bg text-white">
      <PublicHeader />

      {/* Hero */}
      <section className="px-6 py-20 md:py-28 text-center">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-4xl mx-auto">
          Take Control of Your<br/>Financial Future
        </h1>
        <p className="text-neutral-400 mt-6 max-w-2xl mx-auto text-lg">
          Smart finance management made simple. Track expenses, set budgets, and achieve your financial goals with ease.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button onClick={() => navigate('/register')} className="btn-primary text-base px-5 py-3">
            Start Free Trial <Icon name="arrow-right" className="w-4 h-4" />
          </button>
          <button onClick={() => navigate('/login')} className="btn-dark text-base px-5 py-3">Sign In</button>
        </div>
        <p className="text-xs text-neutral-500 mt-4">No credit card required • Free forever</p>

        {/* Hero card preview */}
        <div className="mt-14 max-w-4xl mx-auto rounded-2xl bg-gradient-purple p-6 text-left shadow-2xl">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-white/80 text-sm">Total Balance</p>
              <p className="text-4xl md:text-5xl font-bold mt-2">$24,586.50</p>
            </div>
            <Icon name="trending-up" className="w-8 h-8 text-emerald-300" />
          </div>
          <div className="grid grid-cols-3 gap-3 mt-6 text-sm">
            {[['Income','$8,420','emerald-300'],['Expenses','$3,254','red-300'],['Savings','$5,166','sky-300']].map(([l,v,c]) => (
              <div key={l} className="bg-white/10 rounded-lg p-3 backdrop-blur">
                <p className="text-white/70">{l}</p>
                <p className={`font-semibold mt-1 text-${c}`}>{v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-16">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-center">Everything you need to manage your finances</h2>
          <p className="text-neutral-400 text-center mt-3">Powerful features designed to help you achieve financial success</p>
          <div className="grid md:grid-cols-3 gap-4 mt-12">
            {features.map((f) => (
              <div key={f.title} className="card hover:border-purple-500/40 transition">
                <div className="w-10 h-10 rounded-lg bg-white/10 grid place-items-center mb-4">
                  <Icon name={f.icon} className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-lg">{f.title}</h3>
                <p className="text-neutral-400 text-sm mt-1">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose */}
      <section className="px-6 py-16">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold">Why choose FinanceTracker?</h2>
            <p className="text-neutral-400 mt-3">
              Join thousands of users who have transformed their financial lives with our comprehensive money management platform.
            </p>
            <ul className="mt-6 space-y-3">
              {benefits.map((b) => (
                <li key={b} className="flex items-center gap-3">
                  <Icon name="check-circle" className="w-5 h-5 text-emerald-400" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <button onClick={() => navigate('/register')} className="btn-primary mt-8">
              Get Started Today <Icon name="arrow-right" className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {stats.map((s) => (
              <div key={s.l} className="card">
                <p className="text-3xl font-bold">{s.v}</p>
                <p className="text-neutral-400 mt-2 text-sm">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 bg-gradient-purple text-center">
        <h2 className="text-3xl md:text-4xl font-bold">Ready to take control of your finances?</h2>
        <p className="text-white/80 mt-3">Start your free trial today. No credit card required.</p>
        <button onClick={() => navigate('/register')} className="btn-dark mt-6">
          Create Free Account <Icon name="arrow-right" className="w-4 h-4" />
        </button>
      </section>

      <PublicFooter />
    </div>
  );
}
