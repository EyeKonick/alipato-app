-- Phase 5: reminders are sent once. A reminder carries a key (for example
-- "invoice_overdue:<id>") and the same key never creates a second notification for a person.
alter table public.notifications add column if not exists dedupe_key text;
create unique index if not exists notifications_recipient_dedupe
  on public.notifications (recipient_id, dedupe_key);
create index if not exists notifications_recipient_created
  on public.notifications (recipient_id, created_at desc);

create index if not exists tasks_status_due on public.tasks (status, due_date);
create index if not exists task_comments_task on public.task_comments (task_id, created_at);
