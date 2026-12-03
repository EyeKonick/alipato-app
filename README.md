# Alipato Ops

Private operations app for the Alipato team: clients, demos and live projects, quotes and
agreements, retainers and income, expenses and subscriptions, tasks, notifications and
client-site analytics.

## Setup

1. Create a free Supabase project.
2. In the SQL editor, run `supabase/migrations/0001_init.sql`.
3. Auth → Providers → Email: turn **off** "Allow new users to sign up".
4. Auth → Users → **Invite** the three team members (each sets a password from the email).
5. Copy `.env.local.example` to `.env.local` and fill in the keys.
6. `npm install` then `npm run dev` → http://localhost:3000

Deploy on Vercel with the same environment variables.
