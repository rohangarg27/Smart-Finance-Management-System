import { useEffect, useState } from 'react';
import { api, formatMoney } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';

export default function Reports() {
  const { user } = useAuth();
  const toast = useToast();
  const [monthly, setMonthly] = useState([]);
  const [byCatExp, setByCatExp] = useState([]);
  const [byCatInc, setByCatInc] = useState([]);
  const [months, setMonths] = useState(6);

  useEffect(() => {
    Promise.all([
      api(`/stats/monthly?months=${months}`),
      api('/stats/by-category?type=expense'),
      api('/stats/by-category?type=income'),
    ]).then(([m, e, i]) => {
      setMonthly(m.monthly);
      setByCatExp(e.categories);
      setByCatInc(i.categories);
    }).catch((err) => toast.push(err.message, 'error'));
  }, [months]);

  const totalExpense = byCatExp.reduce((s, c) => s + c.total, 0);
  const totalIncome = byCatInc.reduce((s, c) => s + c.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Reports</h2>
          <p className="text-neutral-400">Trends and breakdowns of your finances</p>
        </div>
        <select className="input max-w-xs" value={months} onChange={(e)=>setMonths(Number(e.target.value))} aria-label="Time range">
          <option value={3}>Last 3 months</option>
          <option value={6}>Last 6 months</option>
          <option value={12}>Last 12 months</option>
          <option value={24}>Last 24 months</option>
        </select>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-semibold mb-4">Monthly cash flow</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={monthly}>
                <CartesianGrid stroke="#1f1f1f" strokeDasharray="3 3"/>
                <XAxis dataKey="month" stroke="#9ca3af"/>
                <YAxis stroke="#9ca3af"/>
                <Tooltip contentStyle={{background:'#111',border:'1px solid #2a2a2a'}} formatter={(v)=>formatMoney(v,user?.currency)}/>
                <Legend/>
                <Bar dataKey="income" fill="#10b981" radius={[4,4,0,0]}/>
                <Bar dataKey="expense" fill="#ef4444" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4">Net trend</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <AreaChart data={monthly.map(m => ({ ...m, net: (m.income||0) - (m.expense||0) }))}>
                <defs>
                  <linearGradient id="net" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.6}/>
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1f1f1f" strokeDasharray="3 3"/>
                <XAxis dataKey="month" stroke="#9ca3af"/>
                <YAxis stroke="#9ca3af"/>
                <Tooltip contentStyle={{background:'#111',border:'1px solid #2a2a2a'}} formatter={(v)=>formatMoney(v,user?.currency)}/>
                <Area type="monotone" dataKey="net" stroke="#a855f7" fill="url(#net)"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <BreakdownCard title="Expenses by category" total={totalExpense} data={byCatExp} currency={user?.currency}/>
        <BreakdownCard title="Income by category" total={totalIncome} data={byCatInc} currency={user?.currency}/>
      </div>
    </div>
  );
}

function BreakdownCard({ title, total, data, currency }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-sm text-neutral-400">Total {formatMoney(total, currency)}</span>
      </div>
      {data.length === 0 ? (
        <p className="text-neutral-500 text-sm py-12 text-center">No data yet.</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data} dataKey="total" nameKey="name" innerRadius={40} outerRadius={75} paddingAngle={2}>
                  {data.map((c, i) => <Cell key={i} fill={c.color}/>)}
                </Pie>
                <Tooltip contentStyle={{background:'#111',border:'1px solid #2a2a2a'}} formatter={(v)=>formatMoney(v,currency)}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-2 text-sm self-center">
            {data.slice(0, 8).map((c) => {
              const pct = total ? Math.round((c.total / total) * 100) : 0;
              return (
                <li key={c.name} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full" style={{background:c.color}}/>
                    <span className="truncate">{c.name}</span>
                  </div>
                  <div className="text-neutral-300 whitespace-nowrap">{formatMoney(c.total, currency)} <span className="text-neutral-500">({pct}%)</span></div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
