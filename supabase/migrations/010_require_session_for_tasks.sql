-- can_view_task treated "belongs to no personal space" as visible to everyone,
-- without ever checking there is a signed-in person. While the demo_open_*
-- policies were in place that made no difference; with them gone it meant the
-- whole team board -- every business, legal and financial task -- was readable
-- by anyone holding the public anon key, which ships in the browser bundle.
--
-- Being on the team is now the precondition, and the existing rules decide the
-- rest from there.
create or replace function public.can_view_task(t tasks)
returns boolean
language sql stable security definer set search_path to 'public'
as $$
  select
    public.current_app_user_id() is not null
    and (
      t.space is null
      or public.current_app_user_id() = t.space
      or public.is_super_admin(public.current_app_user_id())
      or public.current_app_user_id() = t.assignee_id
      or public.current_app_user_id() = t.owner_id
      or exists (
        select 1 from public.task_shares s
        where s.task_id = t.id and s.user_id = public.current_app_user_id()
      )
    );
$$;
