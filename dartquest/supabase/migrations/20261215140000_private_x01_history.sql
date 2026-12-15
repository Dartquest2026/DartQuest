create table public.x01_local_results(
  owner uuid not null references public.profiles(id) on delete cascade,
  id text not null check(id ~ '^[0-9]{10,16}$'),
  ended timestamptz not null check(isfinite(ended)),
  points integer not null check(points in (101,170,201,301,501)),
  names text[] not null check(cardinality(names) between 1 and 4 and array_ndims(names)=1 and octet_length(names::text)<=1024),
  winner integer not null check(winner>=0 and winner<cardinality(names)),
  tally integer[] not null check(cardinality(tally)=cardinality(names)),
  by_sets boolean not null,
  report jsonb not null check(jsonb_typeof(report)='object' and report ? 'legs' and jsonb_typeof(report->'legs')='array'
    and jsonb_array_length(report->'legs')>0 and octet_length(report::text)<=4194304),
  primary key(owner,id)
);
create index x01_local_recent on public.x01_local_results(owner,ended desc,id);
alter table public.x01_local_results enable row level security;
revoke all on public.x01_local_results from public,anon,authenticated;
grant select,insert on public.x01_local_results to authenticated;
create policy read_own_results on public.x01_local_results for select to authenticated using(owner=(select auth.uid()));
create policy save_own_results on public.x01_local_results for insert to authenticated with check(owner=(select auth.uid()));
-- Local reports never count towards online rankings.
create view public.x01_history with(security_invoker=true) as
 select owner,id,'Lokal'::text as source,ended,points,names,winner,tally,by_sets,(report->'partial'='true'::jsonb) as partial
 from public.x01_local_results
 union all
 select (select auth.uid()),id::text,'Online'::text,changed,points,names,turn_no-1,
   case when sets_needed>0 then sets else legs end,sets_needed>0,match_started is null
 from public.quick_duels where status='finished' and (select auth.uid()) in (host,guest);
revoke all on public.x01_history from public,anon,authenticated;
grant select on public.x01_history to authenticated;
