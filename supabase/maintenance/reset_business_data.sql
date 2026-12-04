-- Clears all test data so the team can start entering real data.
-- Run in the Supabase SQL editor. THIS CANNOT BE UNDONE.
--
-- KEPT:    team accounts (profiles / sign-ins), Settings (company details, Discord webhook),
--          plan templates.
-- DELETED: clients, projects, quotes, agreements, invoices, payments, retainers,
--          expenses, subscriptions, tasks and comments, notifications, tracked sites and visits.

-- Step 1 (optional): see what will be deleted. Run this part alone first.
select 'clients' as what, count(*) from public.clients
union all select 'projects', count(*) from public.projects
union all select 'quotes', count(*) from public.quotes
union all select 'agreements', count(*) from public.agreements
union all select 'invoices', count(*) from public.invoices
union all select 'payments', count(*) from public.payments
union all select 'retainers', count(*) from public.retainers
union all select 'expenses', count(*) from public.expenses
union all select 'subscriptions', count(*) from public.subscriptions
union all select 'tasks', count(*) from public.tasks
union all select 'notifications', count(*) from public.notifications
union all select 'sites', count(*) from public.sites
union all select 'events', count(*) from public.events;

-- Step 2: delete it all in one go.
truncate table
  public.events,
  public.sites,
  public.notifications,
  public.task_comments,
  public.tasks,
  public.payments,
  public.invoices,
  public.retainers,
  public.agreements,
  public.quote_items,
  public.quotes,
  public.project_members,
  public.projects,
  public.expenses,
  public.subscriptions,
  public.clients
restart identity cascade;
