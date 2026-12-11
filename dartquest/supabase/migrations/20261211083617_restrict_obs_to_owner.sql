create table public.obs_owner_access (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);

alter table public.obs_owner_access enable row level security;
revoke all on public.obs_owner_access from anon, authenticated;
grant select on public.obs_owner_access to authenticated;

create policy "obs_owner_access_self"
on public.obs_owner_access for select to authenticated
using (user_id = (select auth.uid()));

create policy "obs_profile_live_owner_access"
on public.obs_profile_live as restrictive for all to authenticated
using ((select exists (select from public.obs_owner_access)))
with check ((select exists (select from public.obs_owner_access)));
