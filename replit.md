# FinanceTracker

A complete personal finance management web app inspired by [Mintable](https://github.com/kevinschaich/mintable). Track transactions, set budgets, and visualize your financial trends.

## Stack

- **Frontend**: React 18 + Vite + Tailwind CSS + React Router + Recharts
- **Backend**: Node.js + Express + better-sqlite3 (SQLite)
- **Auth**: bcryptjs + JSON Web Tokens (stored as both cookie and localStorage)

## Project structure

```
server/         Express API
  index.js      App entry, port 3001
  routes.js     All REST endpoints (/api/*)
  auth.js       JWT auth + bcrypt
  db.js         SQLite schema and seed data
client/         Vite + React frontend (port 5000)
  src/
    App.jsx     Routes (public/private)
    pages/      Landing, Auth, Dashboard, Transactions, Budgets, Categories, Accounts, Reports, Settings, Info
    components/ Layout (header/sidebar/footer), Modal, Toast, Icon
    lib/        api.js (fetch wrapper), auth.jsx (auth context)
data/           SQLite database (gitignored)
dist/           Production build (gitignored)
```

## Scripts

- `npm run dev` — concurrently runs the API on 3001 and Vite dev on 5000 with `/api` proxy
- `npm run build` — produces `dist/` for production
- `npm start` — runs Express in production mode (serves built React from `dist/`)

## Features

- Email + password auth with default-seeded categories and a starter Cash account
- Dashboard with monthly stats, line + pie charts, recent transactions, budgets snapshot
- Full CRUD for transactions, budgets, categories, accounts
- Filterable transaction list with search, type and category filters
- Budget tracking with per-period spend calculation
- Reports page with monthly cash flow, net trend, and category breakdowns
- Multi-currency settings on user profile and per-account
- CSV export of all transactions
- Fully accessible: keyboard-focusable buttons, aria-labels, modal Escape key handling, focus rings

## Workflow

A single workflow `Start application` runs `npm run dev` on port 5000 (webview).
