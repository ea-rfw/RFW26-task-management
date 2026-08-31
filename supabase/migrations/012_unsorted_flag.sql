-- Quick-add captures a thought without stopping to categorise it, and the
-- dashboard's "needs sorting" nudge chases those until someone fills in the
-- lane and priority. The flag had nowhere to live, so the nudge reset to zero
-- on every refresh and jotted-down tasks quietly stopped being chased.
alter table tasks add column if not exists unsorted boolean not null default false;
