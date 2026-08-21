-- Real policies for the tables added in 005, replacing their demo_open_*
-- stand-ins. A person's space is their own; Super Admins can reach any of it,
-- which is what backs the "View as" switcher now that it is Super-Admin-only.

create or replace function public.owns_or_admin(owner uuid)
returns boolean
language sql stable security definer set search_path to 'public'
as $$
  select owner = public.current_app_user_id()
      or public.is_super_admin(public.current_app_user_id());
$$;

do $$
declare t text;
begin
  -- Personal collections: the owner, plus Super Admins.
  foreach t in array array['stickies', 'notepads', 'focus_picks', 'archive_entries'] loop
    execute format('drop policy if exists demo_open_%1$s on %1$I', t);
    execute format(
      'create policy %1$s_owner on %1$I for all
         using (public.owns_or_admin(user_id))
         with check (public.owns_or_admin(user_id))', t);
  end loop;
end $$;

-- A checklist tick follows the visibility of the routine it belongs to.
drop policy if exists demo_open_checklist_ticks on checklist_ticks;
create policy checklist_ticks_by_template on checklist_ticks for all
  using (exists (
    select 1 from tasks t where t.id = checklist_ticks.template_id and public.can_view_task(t.*)
  ))
  with check (exists (
    select 1 from tasks t where t.id = checklist_ticks.template_id and public.can_view_task(t.*)
  ));

-- The practice's numbers are between Nataly and Jean.
drop policy if exists demo_open_kpi_entries on kpi_entries;
drop policy if exists demo_open_kpi_notes on kpi_notes;
create policy kpi_entries_admin on kpi_entries for all
  using (public.is_super_admin(public.current_app_user_id()))
  with check (public.is_super_admin(public.current_app_user_id()));
create policy kpi_notes_admin on kpi_notes for all
  using (public.is_super_admin(public.current_app_user_id()))
  with check (public.is_super_admin(public.current_app_user_id()));
