-- New accounts start inactive, so an account nobody approved never counts as a team member,
-- even if "Allow new users to sign up" is ever switched back on in Supabase Auth.
-- Existing accounts keep their current value. After creating a member in Auth → Users,
-- activate them here:  update public.profiles set active = true where email = '<their email>';
alter table public.profiles alter column active set default false;
