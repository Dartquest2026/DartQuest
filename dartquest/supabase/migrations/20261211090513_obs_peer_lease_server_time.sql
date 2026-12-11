create function public.read_obs_profile_peer(peer_role text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'source', live.source,
    'state', live.state,
    'updated_at', live.updated_at,
    'lease_ms', floor(extract(epoch from (live.updated_at + interval '8500 milliseconds' - now())) * 1000)
  )
  from public.obs_profile_live as live
  where live.user_id = (select auth.uid())
    and live.role = peer_role
    and live.updated_at > now() - interval '8500 milliseconds'
$$;

revoke all on function public.read_obs_profile_peer(text) from public, anon, authenticated;
grant execute on function public.read_obs_profile_peer(text) to authenticated;
