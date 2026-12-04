-- Phase 3: agreements keep their payment terms; invoices can be issued later.
alter table public.agreements
  add column if not exists payment_terms text not null default 'full_upfront'
    check (payment_terms in ('full_upfront', 'split_50_50')),
  add column if not exists signed_at timestamptz;

alter table public.retainers
  add column if not exists notes text;

create index if not exists invoices_status_due on public.invoices (status, due_date);
create index if not exists payments_paid_on on public.payments (paid_on);
create index if not exists expenses_spent_on on public.expenses (spent_on);
