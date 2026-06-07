# FinTrack — Personal Finance Tracker

A clean MVP built with **Next.js 14 + Supabase + Tailwind CSS**, deployable to Vercel in minutes.

## Features
- Dashboard with income, expenses, savings & savings rate
- Add income (amount, source, date)
- Add expense (amount, category, date, note)
- Transactions list with monthly filter
- Full auth (sign up / sign in / sign out)
- Row-level security — every user sees only their own data

---

## 1. Supabase Setup

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor** and paste + run the contents of `supabase-schema.sql`.
3. Go to **Settings → API** and copy:
   - `Project URL`
   - `anon public` key

---

## 2. Local Development

```bash
# Install dependencies
npm install

# Copy env template
cp .env.local.example .env.local
# → Paste your Supabase URL and anon key into .env.local

# Run dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 3. Deploy to Vercel

```bash
# Install Vercel CLI (optional)
npm i -g vercel

vercel
```

Or push to GitHub and connect the repo at [vercel.com/new](https://vercel.com/new).

Add these environment variables in Vercel dashboard:
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

---

## Project Structure

```
fintrack/
├── app/
│   ├── (app)/              ← Protected routes (require login)
│   │   ├── dashboard/      ← Home + stats + chart
│   │   ├── income/         ← Add income form
│   │   ├── expense/        ← Add expense form
│   │   └── transactions/   ← Full transaction list
│   ├── login/              ← Auth page (login + signup)
│   ├── layout.tsx
│   ├── page.tsx            ← Redirects to /dashboard or /login
│   └── globals.css
├── components/
│   ├── Sidebar.tsx
│   └── MonthFilter.tsx
├── lib/
│   └── supabase.ts         ← Supabase client + shared types/utils
├── supabase-schema.sql     ← Run this in Supabase SQL Editor
└── .env.local.example
```

---

## Upgrade Path (V2 ideas)
- Recurring transactions
- Budget limits per category
- CSV export
- Multiple currencies
- Charts with Recharts (already installed)
