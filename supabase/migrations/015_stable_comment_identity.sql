-- Saving a task's activity replaced every comment on it, and the browser had
-- no row ids to work with, so "replace" was the only thing it could express.
-- An id the browser mints and keeps lets each entry be matched instead.
--
-- Additive only: a new column, filled from each row's own primary key, plus a
-- constraint and an index. No existing value is read or changed.
alter table comments add column if not exists client_id text;

update comments set client_id = id::text where client_id is null;

alter table comments alter column client_id set not null;

create unique index if not exists comments_task_client_key
  on comments (task_id, client_id);
