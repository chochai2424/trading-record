# Trading Record

A web app to turn broker transaction slips into a ledger and a per-currency
profit/loss dashboard. Multi-user, with in-browser OCR (Tesseract.js) and
Excel/CSV export. See `BUILD-PLAN.md` for the full roadmap.

**Status: complete (Phases 0–7).** The full app: email/password auth with
per-user isolation (Postgres RLS), a trades ledger (manual add/edit/delete),
**in-browser slip OCR** (Tesseract.js) with an editable confirm card, realized
**P/L per round**, a per-currency **dashboard** (KPIs, monthly P/L bar,
cumulative equity curve, per-ticker table), and **Excel/CSV export**. A code
review pass has been applied (see "Review notes" below). The UI wears the
**"Dime" dark/green skin** (`DESIGN.md`).

**Buy vs Sell is read from the slip's accent colour** (green→Buy, red→Sell) —
more reliable than OCR'ing the thin label. `src/lib/color.js` votes vivid green
vs red/salmon pixels; the OCR'd word is the fallback when the colour is
inconclusive. Runnable self-check: `node src/lib/color.js`.

Run the calc + parser self-check any time with: `node src/lib/calc.test.mjs`
— it covers total_cost, round detection, partial sells, fee assembly, the
monthly/summary aggregations, and **parses both real sample slips** (fixtures in
`src/lib/__fixtures__/`) end-to-end.

Note: on first slip upload, Tesseract.js downloads ~a few MB of English language
data from a CDN, so the first read is slower and needs a network connection.

## Prerequisites

- Node 20+ and npm
- A free [Supabase](https://supabase.com) account

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a Supabase project** at supabase.com (New project). Once it's
   ready, go to **Project Settings → API** and copy the **Project URL** and the
   **anon public** key.

3. **Add your keys.** Copy the example env file and paste your values:

   ```bash
   cp .env.example .env
   ```

   Then edit `.env`:

   ```
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

4. **Create the database table.** In the Supabase dashboard open **SQL Editor**,
   paste the contents of `supabase/migrations/0001_trades.sql`, and run it. This
   creates the `trades` table and turns on Row-Level Security so each user can
   only ever see their own rows.

5. **(Optional) turn off email confirmation for faster testing.** In Supabase:
   **Authentication → Providers → Email**, disable "Confirm email" while
   developing so sign-up logs you straight in.

6. **Run it**

   ```bash
   npm run dev
   ```

   Open the printed URL. Sign up, then sign in — you'll land on an empty Ledger
   with a Dashboard tab.

## Verify per-user isolation (the Phase 0 acceptance test)

Sign up as two different accounts. Because RLS filters every query by
`auth.uid()`, neither account can read the other's trades — even though they
share one table. (There are no trades to see yet; this is verified in full once
Phase 2 adds rows.)

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — serve the production build locally
- `npm run lint` — run oxlint

## Deploy

The frontend is a static Vite build; Supabase is the backend. To put it online:

1. Push this folder to a Git repo (GitHub/GitLab).
2. On **Vercel** or **Netlify**, import the repo. Build command `npm run build`,
   output directory `dist`. (Netlify: add a SPA redirect — a `public/_redirects`
   file containing `/*  /index.html  200` — so refreshes on `/dashboard` work.)
3. Add the two environment variables in the host's dashboard:
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as your `.env`).
4. In Supabase → **Authentication → URL Configuration**, add your deployed URL
   to the allowed redirect/site URLs.
5. Deploy. Row-Level Security means the public anon key is safe to ship.

**Production check:** sign up a second account on the live site and confirm it
sees none of the first account's trades.

## Project structure

```
src/
  lib/
    supabase.js     Supabase client (from env; null when unconfigured)
    trades.js       all Supabase CRUD for trades (the repository layer)
    calc.js         business rules: fee, total_cost, round P/L, aggregations
    color.js        Buy/Sell from slip accent colour (self-check: node src/lib/color.js)
    slip.js         pure OCR-text parser -> draft trade row (colour hint overrides order)
    ocr.js          browser OCR pipeline (canvas preprocess + colour vote + Tesseract.js)
    export.js       xlsx / csv export (SheetJS)
    format.js       money / number / date display helpers
    calc.test.mjs   runnable self-check (node src/lib/calc.test.mjs)
    __fixtures__/   real OCR text of both sample slips (parser tests)
  context/AuthContext.jsx   session state + signUp/signIn/signOut
  components/
    AuthForm.jsx    email/password sign-in + sign-up
    Layout.jsx      authenticated shell: sidebar nav, top bar, currency lens, sign-out
    icons.jsx       inline SVG icon set + Dime logo mark
    TradeForm.jsx   add/edit trade + slip-confirm card (live total)
    TradeTable.jsx  presentational ledger table
    SlipUpload.jsx  upload -> OCR (progress) -> confirm flow
    DashboardView.jsx  presentational dashboard
    Charts.jsx      Recharts monthly-bar + equity-curve
  pages/
    Ledger.jsx      ledger container (load, add/edit/delete, export, upload)
    Dashboard.jsx   dashboard container (load + derive P/L)
  App.jsx           auth gate + routing
  main.jsx          app entry: wraps App in <AuthProvider>
  index.css         Tailwind + dark theme + focus rings
supabase/migrations/
  0001_trades.sql   trades table + Row-Level Security
tailwind.config.js  dark "OLED" theme tokens
```

Architecture: dependencies point one way — `pages → components → lib`. All SQL
is confined to `lib/trades.js`; all business rules to `lib/calc.js`; the OCR
model call is isolated in `lib/ocr.js` so it can be swapped (e.g. for a vision
API) without touching the parser or UI.

## Review notes

A correctness + security pass was applied on completion:

- `total_cost` from a slip now uses the slip's **stated Stock Amount** (± fee),
  which matches the broker's cash exactly (the displayed executed price is
  rounded); `share × price` is only the fallback.
- Fee assembly is clamped to ≥ 0 (a coupon larger than commission + VAT can't
  make the fee negative).
- Auth session load can't hang the app (it falls through to the login screen on
  error).
- The trade form validates `total_cost` as well as the other fields.
- Per-user isolation is enforced by Postgres RLS; `update`/`delete` can't
  reassign ownership. The anon key in the browser is expected and safe.
