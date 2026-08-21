-- The archive is a diary, so when an entry was made is the point of it.
-- Rewriting the whole list on every save regenerated created_at and quietly
-- moved every entry to "Today". Carrying the id the browser assigned lets a
-- save insert only what is new and delete only what was removed, leaving
-- existing rows -- and their timestamps -- alone.
alter table archive_entries add column if not exists client_id text;
create unique index if not exists archive_client_idx
  on archive_entries(user_id, client_id) where client_id is not null;
