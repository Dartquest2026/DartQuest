create table public.x01_sharing (
 owner uuid primary key references public.profiles(id) on delete cascade
);
alter table public.x01_sharing enable row level security;
revoke all on public.x01_sharing from public,anon,authenticated;
grant select,insert,delete on public.x01_sharing to authenticated;
create policy manage_own_sharing on public.x01_sharing for all to authenticated
 using (owner=(select auth.uid())) with check(owner=(select auth.uid()));
create or replace function private.dq_career(profile_id uuid default null, invitation text default null)
returns jsonb language sql stable security definer set search_path='' as $$
with target as (
 select p.*,exists(select from public.x01_sharing s where s.owner=p.id) shared from public.profiles p where auth.uid() is not null and p.id=coalesce(profile_id,
 (select host from public.quick_duels where id::text=invitation and guest=auth.uid() and status='waiting'),
 (select sender from private.dq_invitations where id::text=invitation and recipient=auth.uid() and not declined))
), allowed as (
 select * from target where id=auth.uid() or shared
), games as (
 select 'l'||r.id game,0 seat,r.points start_score,r.report->'legs' legs
 from public.x01_local_results r join allowed t on r.owner=t.id
 where r.names[1]=t.profile_name and r.report->>'partial'='false'
 union all
 select 'q'||q.id::text,case when q.host=t.id then 0 else 1 end,q.points,
 coalesce(q.previous_legs,'[]')||jsonb_build_array(jsonb_build_object('winner',q.turn_no-1,'visits',q.leg_log))
 from public.quick_duels q join allowed t on t.id in(q.host,q.guest)
 where q.status='finished' and q.match_started is not null
), visits as (
 select game,start_score,n,leg->>'winner'=seat::text won,
 (v->>'points')::int pts,(v->>'darts')::int darts,v->>'rest'='0' finish
 from games cross join lateral jsonb_array_elements(legs) with ordinality l(leg,n)
 cross join lateral jsonb_array_elements(case when jsonb_typeof(leg->'visits')='array' then leg->'visits' else '[]' end) v
 where v->>'player'=seat::text and v->>'points' ~ '^[0-9]{1,3}$' and v->>'darts' ~ '^[123]$'
), doubles as (
 select pts,count(*) hits from visits where won and finish and darts=1
 and (pts=50 or (pts between 2 and 40 and pts%2=0)) group by pts order by hits desc,pts limit 1
), averages as (
 select 3.0*sum(pts)/sum(darts) avg3 from visits group by game having count(distinct n)>=3
), legs501 as (
 select sum(darts) used from visits where start_score=501 and won group by game,n having sum(pts)=501
)
select jsonb_build_object('shared',shared,'name',profile_name,'avatar',avatar_path,'level',player_level,
 'best',(select max(pts) from visits where pts<=180),
 'maxima',(select count(*) from visits where pts=180),
 'finish',(select max(pts) from visits where won and finish and pts<=170),
 'average',(select round(max(avg3),2) from averages),
 'fastest',(select min(used) from legs501),
 'double',(select case when pts=50 then 'Bull' else 'D'||(pts/2)::text end from doubles),
 'hits',(select hits from doubles)) from target
$$;
revoke all on function private.dq_career(uuid,text) from public,anon;
grant execute on function private.dq_career(uuid,text) to authenticated;
create function public.dq_career(profile_id uuid default null, invitation text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select private.dq_career(profile_id,invitation)
$$;
revoke all on function public.dq_career(uuid,text) from public,anon;
grant execute on function public.dq_career(uuid,text) to authenticated;
