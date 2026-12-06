# Alipato Ops

Private operations app for the Alipato team: clients, demos and live projects, quotes and
agreements, retainers and income, expenses and subscriptions, tasks, notifications and
client-site analytics.

## Setup

1. Create a free Supabase project.
2. In the SQL editor, run every file in `supabase/migrations/` in order (0001 → 0006).
3. Auth → Providers → Email: turn **off** "Allow new users to sign up".
4. Auth → Users → **Add user → Create new user** for each member: email
   `<username>@alipatosolutions.com` (e.g. `michael@alipatosolutions.com`), a password,
   and tick **Auto Confirm User**. Members then sign in with just the username.
   To reset a password, edit the user in the same screen.
   New accounts start inactive (migration 0005). Activate each one in the SQL editor:
   `update public.profiles set active = true where email = '<their email>';`
5. Copy `.env.local.example` to `.env.local` and fill in the keys.
6. `npm install` then `npm run dev` → http://localhost:3000

## Deploy on Vercel

1. The GitHub repository must be **private** (Settings → General → Danger Zone → Change visibility).
   The app is internal, and client data must never be committed: `supabase/seed/` is git-ignored.
2. vercel.com → **Add New → Project** → import the repository. Framework: Next.js (detected).
3. **Environment Variables** (Production, Preview and Development):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the publishable (anon) key |
   | `SUPABASE_SERVICE_ROLE_KEY` | the secret (service role) key, marked **Sensitive** |
   | `CRON_SECRET` | a long random string, marked **Sensitive** |
   | `APP_URL` | the app's address, e.g. `https://alipato-ops.vercel.app` (no trailing slash) |
   | `ANALYTICS_SALT` | optional: another long random string |

4. **Deploy**. Vercel reads `vercel.json` and runs `/api/cron/daily` every day at 00:00 UTC
   (8:00 AM Manila): retainer invoices, overdue checks and reminders.
5. After the first deploy, set `APP_URL` to the real address if it changed, and redeploy.
6. Sign in, open **Settings**, and paste the Discord webhook.
7. For each live client site, open **Site Analytics → Track a site** and paste the code into
   that site. The code points at this app's address, so do this after deploying.

Every push to `main` redeploys automatically.
