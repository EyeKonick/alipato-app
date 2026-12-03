-- Alipato Ops: core schema
-- Run in Supabase SQL editor (or `supabase db push`). Disable public sign-ups in
-- Auth settings and invite the 3 team members from the dashboard.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Team
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role text not null default 'member' check (role in ('owner', 'member')),
  avatar_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_team_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active);
$$;

-- ---------------------------------------------------------------------------
-- Clients & projects
-- ---------------------------------------------------------------------------
create type public.client_stage as enum
  ('lead', 'demo', 'quoted', 'agreed', 'in_development', 'live', 'paused', 'cancelled');

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  industry text,
  contact_name text,
  contact_position text,
  phone text,
  email text,
  facebook text,
  address text,
  lead_source text,
  stage public.client_stage not null default 'lead',
  owner_id uuid references public.profiles(id),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  name text not null,
  kind text not null default 'production' check (kind in ('demo', 'production')),
  status text not null default 'planning'
    check (status in ('planning', 'building', 'review', 'live', 'paused', 'archived')),
  demo_url text,
  live_url text,
  domain text,
  host text default 'vercel',
  repo_url text,
  start_date date,
  launch_date date,
  notes text,
  created_at timestamptz not null default now()
);

create table public.project_members (
  project_id uuid references public.projects(id) on delete cascade,
  member_id uuid references public.profiles(id) on delete cascade,
  primary key (project_id, member_id)
);

-- ---------------------------------------------------------------------------
-- Plans, quotes, agreements
-- ---------------------------------------------------------------------------
create table public.plan_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,                -- e.g. "Tier 01 · Starter"
  description text,
  items jsonb not null default '[]', -- [{kind, title, subtitle, bullets[], price, billing}]
  payment_terms text not null default 'full_upfront' check (payment_terms in ('full_upfront', 'split_50_50')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  number text unique,
  title text not null,
  project_description text,
  quote_date date not null default current_date,
  valid_until date,
  payment_terms text not null default 'full_upfront' check (payment_terms in ('full_upfront', 'split_50_50')),
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'declined', 'expired')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  billing text not null default 'one_time' check (billing in ('one_time', 'monthly')),
  title text not null,
  subtitle text,
  bullets text[] not null default '{}',
  qty numeric not null default 1,
  unit_price numeric(12, 2) not null default 0,
  sort_order int not null default 0
);

create table public.agreements (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid references public.quotes(id) on delete set null,
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  agreement_date date not null default current_date,
  client_rep_name text,
  client_rep_position text,
  alipato_rep_name text,
  alipato_rep_position text,
  sections jsonb not null default '[]', -- [{heading, body}]
  total_project_fee numeric(12, 2) not null default 0,
  monthly_retainer numeric(12, 2) not null default 0,
  retainer_start date,
  grace_days int not null default 7,
  status text not null default 'draft' check (status in ('draft', 'sent', 'signed', 'terminated')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Money in
-- ---------------------------------------------------------------------------
create table public.retainers (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  agreement_id uuid references public.agreements(id) on delete set null,
  plan_name text not null,          -- e.g. "Corporate Care Monthly"
  amount numeric(12, 2) not null,
  billing_day int not null check (billing_day between 1 and 31),
  start_date date not null,
  end_date date,
  grace_days int not null default 7,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  agreement_id uuid references public.agreements(id) on delete set null,
  retainer_id uuid references public.retainers(id) on delete set null,
  kind text not null check (kind in ('setup', 'down_payment', 'final_payment', 'retainer', 'other')),
  description text not null,
  amount numeric(12, 2) not null,
  issue_date date not null default current_date,
  due_date date not null,
  period_start date,                -- retainer month
  status text not null default 'due' check (status in ('draft', 'due', 'paid', 'overdue', 'void')),
  created_at timestamptz not null default now(),
  unique (retainer_id, period_start)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references public.invoices(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  amount numeric(12, 2) not null,
  paid_on date not null default current_date,
  method text not null default 'gcash' check (method in ('gcash', 'maya', 'bank', 'cash', 'other')),
  reference text,
  received_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Money out
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  name text not null,               -- e.g. "hcologistics.com domain"
  vendor text,                      -- e.g. Namecheap, Vercel
  category text not null default 'domain'
    check (category in ('domain', 'hosting', 'software', 'ads', 'other')),
  amount numeric(12, 2) not null,
  currency text not null default 'PHP',
  cycle text not null default 'yearly' check (cycle in ('monthly', 'yearly')),
  next_renewal date not null,
  auto_renew boolean not null default true,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  paid_by uuid references public.profiles(id),
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null,
  category text not null default 'other'
    check (category in ('domain', 'hosting', 'software', 'ads', 'contractor', 'equipment', 'other')),
  amount numeric(12, 2) not null,
  spent_on date not null default current_date,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  paid_by uuid references public.profiles(id),
  receipt_url text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Tasks & notifications
-- ---------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  assignee_id uuid references public.profiles(id),
  created_by uuid references public.profiles(id),
  due_date date,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,               -- task_assigned, invoice_due, invoice_overdue, renewal_soon, ...
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.app_settings (
  id int primary key default 1 check (id = 1),
  company_name text not null default 'Alipato Digital Growth & IT Solutions',
  company_email text default 'alipatosolutions@gmail.com',
  company_phone text default '0963 464 4192',
  company_website text default 'www.alipatosolutions.com',
  discord_webhook_url text,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (1);

-- ---------------------------------------------------------------------------
-- Client-site analytics
-- ---------------------------------------------------------------------------
create table public.sites (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  site_key text not null unique default encode(gen_random_bytes(9), 'hex'),
  domain text not null,             -- allowed origin host, e.g. hcologistics.com
  created_at timestamptz not null default now()
);

create table public.events (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.sites(id) on delete cascade,
  type text not null check (type in ('pageview', 'click', 'form_submit')),
  label text,                       -- e.g. "tel", "messenger", "whatsapp", custom data-track
  path text,
  referrer text,
  device text,
  country text,
  visitor_hash text,
  created_at timestamptz not null default now()
);
create index events_site_time on public.events (site_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security: only active team members, everything
-- (events are written by the server collector using the service role key)
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'clients', 'projects', 'project_members', 'plan_templates', 'quotes',
    'quote_items', 'agreements', 'retainers', 'invoices', 'payments', 'subscriptions',
    'expenses', 'tasks', 'task_comments', 'app_settings', 'sites', 'events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy team_all on public.%I for all to authenticated using (public.is_team_member()) with check (public.is_team_member())',
      t);
  end loop;
end $$;

alter table public.notifications enable row level security;
create policy own_notifications on public.notifications for all to authenticated
  using (recipient_id = auth.uid())
  with check (public.is_team_member());

alter publication supabase_realtime add table public.notifications;

-- ---------------------------------------------------------------------------
-- Seed plan templates from current quotations
-- ---------------------------------------------------------------------------
insert into public.plan_templates (name, description, payment_terms, sort_order, items) values
('Tier 01 · Starter', 'One-page site with Essential Care', 'full_upfront', 1, '[
  {"billing":"one_time","title":"Starter Mobile & Desktop Website","subtitle":"TIER 01 · STARTER PACKAGE · SETUP FEE","bullets":["Starter mobile and desktop-ready website (1 page only)","Standard inquiry form","Google Maps setup","Messenger/WhatsApp links"],"unit_price":2800},
  {"billing":"monthly","title":"Monthly Retainer","subtitle":"ESSENTIAL CARE · MONTHLY","bullets":["Managed hosting, HTTPS & domain/DNS upkeep","Inquiry form & Messenger/WhatsApp link upkeep","Up to 2 minor edits/month","Standard support (2–3 business days)"],"unit_price":2000}
]'),
('Custom Corporate', 'Multi-page corporate build with Corporate Care', 'split_50_50', 3, '[
  {"billing":"one_time","title":"Base Setup & Infrastructure","subtitle":"SETUP FEE","bullets":["Mobile- and desktop-ready architecture","Domain/DNS configuration","Google Maps and local SEO setup"],"unit_price":2800},
  {"billing":"one_time","title":"Custom Corporate Development","subtitle":"CUSTOM BUILD","bullets":["Multi-page layout","Custom quote request form","Corporate profile modules","Smart AI chatbot for 24/7 inquiries","Three consolidated revision rounds"],"unit_price":9999},
  {"billing":"monthly","title":"Corporate Care Monthly","subtitle":"CORPORATE CARE · MONTHLY","bullets":["Managed hosting, HTTPS, domain/DNS and performance monitoring","Form and chatbot maintenance","Up to 5 operational updates/month","Priority support within 24 business hours","Monthly traffic and inquiry report"],"unit_price":3500}
]');
