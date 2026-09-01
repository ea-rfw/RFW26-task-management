-- "Weekly" alone never said which day, so a weekly routine was a standing
-- argument about when it was actually due. day_of_week/day_of_month already
-- existed; what was missing was the interval, so "every other Friday" had no
-- way to be stored and came out as plain "weekly".
alter table recurring_rules
  add column if not exists every_n smallint not null default 1
  check (every_n between 1 and 12);
