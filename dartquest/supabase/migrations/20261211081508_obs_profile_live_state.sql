drop policy "dartquest_obs_profile_read" on realtime.messages;
drop policy "dartquest_obs_profile_write" on realtime.messages;

create table public.obs_profile_live (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('training', 'controller')),
  source uuid not null,
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 1024),
  updated_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.obs_profile_live enable row level security;
revoke all on public.obs_profile_live from anon, authenticated;
grant select, insert, update, delete on public.obs_profile_live to authenticated;

create policy "obs_profile_live_select"
on public.obs_profile_live for select to authenticated
using ((select auth.uid()) = user_id);

create policy "obs_profile_live_insert"
on public.obs_profile_live for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "obs_profile_live_update"
on public.obs_profile_live for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "obs_profile_live_delete"
on public.obs_profile_live for delete to authenticated
using ((select auth.uid()) = user_id);

create function public.stamp_obs_profile_live()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.stamp_obs_profile_live() from public, anon, authenticated;

create trigger obs_profile_live_updated_at
before insert or update on public.obs_profile_live
for each row execute function public.stamp_obs_profile_live();
