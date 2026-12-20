# My Travel Manager

A private, single-user travel dashboard. React + Vite + Tailwind on the front end, Supabase (Auth + Postgres + Row Level Security) as the permanent database, jsPDF for PDF export, deployable on Vercel.

You open the site, enter your password, and manage your trips: add, edit, delete, search, sort, filter, and export PDFs (all records, selected records, or a single record).

## How the security works

- **Login** uses Supabase Auth. The login screen asks for a **numeric password only** (digits). Behind the scenes the app signs in with one fixed internal email, `owner@my-travel-manager.app`, which you never type. Your password is not in the code and is never stored in the browser (only Supabase's session token is).
- **There is no sign-up screen.** You create your one admin user in the Supabase dashboard, then switch public sign-ups off.
- **The database enforces access**, not just the UI. Row Level Security policies allow only the logged-in owner (`user_id = auth.uid()`) to read, insert, update or delete rows. Anonymous visitors get no access.
- Only the public **anon** key is used in the app. The **service_role** key is never used and must never be added to this project.

## 1. Set up Supabase (about 5 minutes)

1. Create a free project at <https://supabase.com>.
2. **Create your admin user:** Authentication → Users → *Add user* → *Create new user*. Use exactly this email: `owner@my-travel-manager.app`. For the password, choose a number of **8 or more digits** (Supabase requires at least 6 characters by default). Tick **Auto Confirm User**.
3. **Disable public sign-ups:** Authentication → Sign In / Providers (or Providers → Email) → turn **off** "Allow new users to sign up". Do this after step 2.
4. **Create the table and policies:** SQL Editor → New query → paste the full contents of `supabase/schema.sql` → Run.
5. **Copy your keys:** Project Settings → API. You need the **Project URL** and the **anon public** key. Ignore the `service_role` key.

## 2. Run locally

```bash
npm install
cp .env.example .env.local     # then edit .env.local
npm run dev
```

`.env.local`:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Open the printed local URL, log in with your password, and add a trip.

## 3. Deploy to Vercel

1. Push this folder to a GitHub repository (`.env.local` is git-ignored, so your keys stay out of it).
2. In Vercel: **Add New → Project**, import the repository. Framework preset: **Vite** (build command `npm run build`, output directory `dist`).
3. Under **Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as local) for Production (and Preview if you use it).
4. Deploy.
5. **Auth redirect URLs:** in Supabase → Authentication → URL Configuration, set **Site URL** to your Vercel URL (for example `https://my-travel-manager.vercel.app`) and add it to **Redirect URLs**. Password login does not redirect, but this keeps your project correctly locked to your domain.
6. **Refresh routing:** `vercel.json` rewrites every path to `index.html`, so refreshing the page works and a logged-out visitor is sent to the login screen.

If you change environment variables later, redeploy for them to take effect.

## 4. Verify it works in production

- Open the site in a private window: you must see only the login screen.
- Log in, add a record, refresh the page: you stay logged in and the record is still there.
- In Supabase → Table Editor, confirm the row exists in `travel_records`.
- Optional RLS check: in the SQL editor, `select relrowsecurity, relforcerowsecurity from pg_class where relname = 'travel_records';` should return `true, true`.

## Several people using it at once

Everyone who knows the numeric password opens the same account, so they all see and manage the same records. Changes appear on every open screen within a second or two, with no refresh (a small "Live" badge shows the connection is active). If the live connection drops, the app falls back to checking every 20 seconds and whenever you return to the tab. Data lives in Supabase, so closing the site never loses anything. If two people edit the same record at the same moment, the last save wins.

If you created the table before this feature existed, run `supabase/realtime.sql` once in the SQL Editor.

## Features

- **From Airport → To Airport** on every record (optional), shown as `DXB → DEL`. If your table already exists, run `supabase/add_from_to_airport.sql` once in the SQL Editor (your old Airport Name is kept as the From airport).
- Password-protected, single-admin access; session restored securely on reopen; logout
- **Change Password** from the header (key icon): asks for the current password, then the new one twice; other devices are logged out. No need to open Supabase.
- Stats: total, upcoming, completed trips, total staying days (update live)
- Add / edit / delete with validation and a delete confirmation naming the record
- Coming Date auto-calculates from Going Date + Staying Days (and you can adjust it; Staying Days then follows)
- Search by name or flight, sort (newest, oldest, A–Z), filter by status
- Status is computed from today's date: Upcoming, Ongoing, Completed
- PDF export: all records, selected records (checkboxes), or one record, with page numbers
- Responsive: table on desktop/tablet, cards on phones
- Success toasts appear only after Supabase confirms the write; failures show a clear message and nothing is shown as saved
- Offline banner, expired-session handling, and retry on load failure

## Project structure

```
src/
  components/  Header, DashboardStats, SearchBar, TravelTable, TravelCard,
               EditTravelModal (add + edit), TravelForm, DeleteConfirmation,
               Modal, StatusBadge, EmptyState, Toast
  pages/       Login, Dashboard
  hooks/       useAuth, useTravelRecords, useToast, useOnlineStatus
  lib/         supabase (client), pdfGenerator
  utils/       dates
supabase/schema.sql   table, indexes, trigger, RLS policies
vercel.json           SPA routing
```

## Notes

- Dates are handled as plain `YYYY-MM-DD` values to avoid timezone off-by-one errors.
- Your data lives only in Supabase. Back it up any time with the **Export All** PDF, or from the Supabase Table Editor (export to CSV).
- A numeric password is easier to type but has fewer combinations than a mixed one, so use 8+ digits and avoid dates or repeated digits. Supabase also rate-limits login attempts.
- Forgot your password? Reset it from Supabase → Authentication → Users.


## Mobile number
Every record has an optional **Mobile Number** (shown right after Name, tap to call on phones). If your table already exists, run `supabase/add_mobile_number.sql` once in the Supabase SQL Editor.
