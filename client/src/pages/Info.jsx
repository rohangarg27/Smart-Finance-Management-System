import { useParams, Link } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/Layout.jsx';

const INFO = {
  features: { title: 'Features', body: 'Track transactions, set budgets, visualize trends, manage multiple accounts and currencies, and export your data anytime.' },
  pricing: { title: 'Pricing', body: 'FinanceTracker is free forever for personal use. No hidden fees, no credit card required.' },
  security: { title: 'Security', body: 'Your data is stored privately and protected with industry standard hashing and encryption.' },
  about: { title: 'About', body: 'FinanceTracker helps you take control of your money with a simple, friendly interface.' },
  blog: { title: 'Blog', body: 'Articles and product updates are coming soon.' },
  careers: { title: 'Careers', body: 'We are not currently hiring, but stay tuned!' },
  'help-center': { title: 'Help Center', body: 'Need help? Reach out via the Contact page and we\'ll get back to you soon.' },
  contact: { title: 'Contact', body: 'Email us at hello@financetracker.example for any questions.' },
  faq: { title: 'FAQ', body: 'Q: Is this really free? A: Yes — completely free for personal use.' },
  privacy: { title: 'Privacy', body: 'We never sell your data. Your financial data stays yours.' },
  terms: { title: 'Terms', body: 'By using this service you agree to use it for lawful personal financial tracking purposes.' },
  cookies: { title: 'Cookies', body: 'We use a single cookie to keep you signed in. Nothing more.' },
};

export default function Info() {
  const { slug } = useParams();
  const info = INFO[slug] || { title: 'Info', body: 'Page coming soon.' };
  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader/>
      <main className="flex-1 max-w-3xl mx-auto px-6 py-16">
        <Link to="/" className="text-sm text-purple-400 hover:underline">← Back home</Link>
        <h1 className="text-4xl font-bold mt-4">{info.title}</h1>
        <p className="text-neutral-300 mt-4 leading-relaxed">{info.body}</p>
      </main>
      <PublicFooter/>
    </div>
  );
}
