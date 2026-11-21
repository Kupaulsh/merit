-- Merit cloud sync (optional). Run once in Supabase Dashboard > SQL Editor.
-- Used by BOTH the Flutter app and the website. Safe to run in a project that already hosts other apps
-- (it only creates the merit_data table and does not touch other tables or auth users).

create table if not exists merit_data (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  payload    jsonb not null default '{}',
  updated_at timestamptz default now()
);

alter table merit_data enable row level security;

drop policy if exists "Users manage own merit data" on merit_data;
create policy "Users manage own merit data"
  on merit_data for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
