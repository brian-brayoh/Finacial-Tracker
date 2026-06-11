# FinTrack — Personal Finance Tracker

A clean MVP built with **Next.js 14 + Supabase + Tailwind CSS**, deployable to Vercel.

---

## 🔐 How Authentication Works

This app uses **Supabase Auth** with a **server-side session pattern** using `@supabase/ssr`.

### The Problem with Client-Side Auth
The old `@supabase/auth-helpers-nextjs` package handled auth in the browser. When a user logged in, the session was stored in localStorage — which Next.js server components and middleware can't read. This caused the redirect-after-login to fail silently.

### The Solution: Server-Side Auth via API Routes

Instead of calling Supabase directly from the browser, login/signup/logout go through **Next.js API routes** that run on the server:

```
Browser → POST /api/auth/login → Supabase → sets cookie → redirect to /dashboard
```

**Why this works:**
- The server sets the session as an **HTTP cookie** (not localStorage)
- The cookie is sent with every subsequent request
- `middleware.ts` reads that cookie to protect routes
- Server components can also read it to fetch user-specific data

### Auth Flow Step by Step

1. User fills in email + password on `/login`
2. Browser sends `POST /api/auth/login` with credentials
3. Server calls `supabase.auth.signInWithPassword()` 
4. Supabase returns a session — the server writes it as a secure cookie
5. Browser receives `{ success: true }` and does `window.location.replace("/dashboard")`
6. Every page request goes through `middleware.ts` which checks the cookie
7. If no valid session cookie → redirect to `/login`
8. If valid session → allow through to the page

### Key Files

| File | Role |
|---|---|
| `app/login/page.tsx` | Login/signup UI — calls API routes via `fetch()` |
| `app/api/auth/login/route.ts` | Server: signs in with Supabase, sets cookie |
| `app/api/auth/signup/route.ts` | Server: creates account, sets cookie if confirmed |
| `app/api/auth/logout/route.ts` | Server: clears session cookie |
| `middleware.ts` | Runs on every request — redirects unauthenticated users to `/login` |
| `lib/supabase.ts` | Browser Supabase client (for data fetching in client components) |
| `lib/supabase-server.ts` | Server Supabase client (for data fetching in server components) |

### Packages Used

| Package | Purpose |
|---|---|
| `@supabase/supabase-js` | Core Supabase client |
| `@supabase/ssr` | SSR-compatible auth helpers (replaces deprecated `auth-helpers-nextjs`) |

---

## 🗄️ Database (Supabase)

Run `supabase-schema.sql` in your Supabase SQL Editor to create the tables.

### Tables

**income**
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key, auto-generated |
| user_id | uuid | Links to `auth.users` |
| amount | numeric | Must be > 0 |
| source | text | Salary, Freelance, etc. |
| date | date | Transaction date |
| created_at | timestamptz | Auto-set |

**expenses**
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key, auto-generated |
| user_id | uuid | Links to `auth.users` |
| amount | numeric | Must be > 0 |
| category | text | Rent, Food, Transport, etc. |
| note | text | Optional description |
| date | date | Transaction date |
| created_at | timestamptz | Auto-set |

### Row Level Security (RLS)
Both tables have RLS enabled. Users can only read and write their own rows — enforced at the database level, not just in code.

---

## 🚀 Setup

### 1. Supabase
1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → run `supabase-schema.sql`
3. Go to **Authentication → Providers → Email** → turn OFF **Confirm email** (for easier local dev)
4. Go to **Settings → API** → copy your Project URL and anon key

### 2. Local Development
```bash
npm install
cp .env.local.example .env.local
# Add your Supabase URL and anon key to .env.local
npm run dev
```

### 3. Deploy to Vercel
```bash
git add .
git commit -m "initial commit"
git push
```
Connect repo at [vercel.com/new](https://vercel.com/new) and add environment variables:
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

---

## 📁 Project Structure

```
fintrack/
├── app/
│   ├── (app)/                  ← Protected routes (require login)
│   │   ├── layout.tsx          ← Checks session, shows sidebar
│   │   ├── dashboard/          ← Stats, chart, recent transactions
│   │   ├── income/             ← Add income form
│   │   ├── expense/            ← Add expense form
│   │   └── transactions/       ← Full transaction list with filter
│   ├── api/
│   │   └── auth/
│   │       ├── login/          ← POST: sign in server-side
│   │       ├── signup/         ← POST: sign up server-side
│   │       └── logout/         ← POST: sign out server-side
│   ├── login/                  ← Public auth page
│   ├── layout.tsx              ← Root layout
│   └── page.tsx                ← Redirects to /dashboard or /login
├── components/
│   ├── Sidebar.tsx             ← Navigation + sign out
│   └── MonthFilter.tsx         ← Month dropdown filter
├── lib/
│   ├── supabase.ts             ← Browser client + shared types/utils
│   └── supabase-server.ts      ← Server client for server components
├── middleware.ts               ← Route protection on every request
├── supabase-schema.sql         ← Run once in Supabase SQL Editor
└── .env.local.example          ← Copy to .env.local and fill in keys
```

---

## 🔮 Upgrade Path (V2 Ideas)
- Recurring transactions
- Budget limits per category with alerts
- CSV/PDF export
- Charts breakdown by category (pie chart)
- Multiple currencies
- Mobile app via React Native + same Supabase backend
