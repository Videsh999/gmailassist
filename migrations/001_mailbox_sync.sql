create table if not exists mailbox_sync (
  id text primary key,
  account text not null,
  payload jsonb not null,
  synced_at timestamptz not null,
  updated_at timestamptz not null default now()
);
