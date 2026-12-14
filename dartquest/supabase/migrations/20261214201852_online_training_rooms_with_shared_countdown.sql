create table private.dq_rooms(
 code text primary key, host uuid not null references auth.users on delete cascade,
 task jsonb not null, round_id uuid not null default gen_random_uuid(),
 begins timestamptz, expires timestamptz not null default now()+interval '3 hours'
);
create table private.dq_seats(
 room text references private.dq_rooms on delete cascade,
 player uuid references auth.users on delete cascade,
 joined timestamptz not null default clock_timestamp(), seen timestamptz not null default now(),
 ready boolean not null default false, score integer not null default 0,
 done boolean not null default false, run_id uuid not null default gen_random_uuid(),
 primary key(room,player)
);
alter table private.dq_rooms enable row level security;
alter table private.dq_seats enable row level security;
revoke all on private.dq_rooms, private.dq_seats from public,anon,authenticated;

create function private.dq_training_room(action text, pin text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); r private.dq_rooms; seat private.dq_seats; players jsonb;
 cfg jsonb; game text; mins integer; target integer; route jsonb; next_host uuid;
begin
 if u is null or not exists(select 1 from public.profiles where id=u) then raise exception 'Profil erforderlich'; end if;
 if action in ('create','next') then
  game:=payload->>'game'; mins:=(payload->>'minutes')::int;
  target:=coalesce((payload->>'favoriteDouble')::int,16);
  route:=coalesce(payload->'route','[16,8,4]'::jsonb);
  if game is null or game not in ('bulls-warm-up','t20-combo','triple-20-19-18-combo','favorite-double','double-route','around-the-clock','focus-switch')
   or mins is null or mins not in (5,10,15) or target not in (20,18,16,12,10,8,6,4,2,1)
   or route not in ('[16,8,4]'::jsonb,'[20,10,5]'::jsonb,'[12,6,3]'::jsonb,'[4,2,1]'::jsonb)
   then raise exception 'Ungültige Übung'; end if;
  cfg:=jsonb_build_object('game',game,'minutes',case when game='around-the-clock' then 0 else mins end,
    'route',route,'favoriteDouble',target,'includeBull',coalesce((payload->>'includeBull')::boolean,false));
 end if;
 if action='create' then
  delete from private.dq_rooms where expires<now();
  if (select count(*) from private.dq_rooms where host=u)>=5 then raise exception 'Bitte zuerst einen Raum verlassen'; end if;
  pin:=upper(left(replace(gen_random_uuid()::text,'-',''),10));
  insert into private.dq_rooms(code,host,task) values(pin,u,cfg);
 end if;
 select * into r from private.dq_rooms where code=pin and expires>now() for update;
 if not found then raise exception 'Raum nicht gefunden oder abgelaufen'; end if;
 if action in ('join','create') and not exists(select from private.dq_seats where room=pin and player=u) then
  if r.begins is not null then raise exception 'Training läuft bereits'; end if;
  if (select count(*) from private.dq_seats where room=pin)>=4 then raise exception 'Raum ist voll'; end if;
  insert into private.dq_seats(room,player) values(pin,u);
 end if;
 select * into seat from private.dq_seats where room=pin and player=u;
 if not found then raise exception 'Keine Teilnahme an diesem Raum'; end if;
 if action='leave' then
  delete from private.dq_seats where room=pin and player=u;
  if r.host=u then
   select player into next_host from private.dq_seats where room=pin order by seen desc limit 1;
   if next_host is null then delete from private.dq_rooms where code=pin;
   else update private.dq_rooms set host=next_host where code=pin; end if;
  end if;
  return '{}'::jsonb;
 end if;
 if action in ('ready','start','next','remove','score') and (payload->>'round') is distinct from r.round_id::text then
  raise exception 'Runde hat gewechselt'; end if;
 if action='ready' and r.begins is null then
  update private.dq_seats set ready=coalesce((payload->>'ready')::boolean,false) where room=pin and player=u;
 elsif action='remove' and r.host=u then
  delete from private.dq_seats where room=pin and player<>u and run_id::text=payload->>'seat'
    and (r.begins is null or seen<now()-interval '30 seconds');
 elsif action='start' then
  if r.host<>u or r.begins is not null or (select count(*) from private.dq_seats where room=pin)<2
    or exists(select from private.dq_seats where room=pin and (not ready or seen<now()-interval '10 seconds'))
   then raise exception 'Mindestens zwei Spieler und alle bereit erforderlich'; end if;
  update private.dq_rooms set begins=clock_timestamp()+interval '6 seconds' where code=pin returning * into r;
 elsif action='score' and now()>=r.begins and not seat.done then
  update private.dq_seats set score=greatest(0,least(999999,(payload->>'score')::int)),
    done=coalesce((payload->>'done')::boolean,false) where room=pin and player=u;
 elsif action='next' then
  if r.host<>u or r.begins is null or exists(select from private.dq_seats where room=pin and not done)
    then raise exception 'Bitte auf alle Ergebnisse warten'; end if;
  update private.dq_rooms set begins=null,task=cfg,round_id=gen_random_uuid(),expires=now()+interval '3 hours' where code=pin returning * into r;
  update private.dq_seats set ready=false,score=0,done=false,run_id=gen_random_uuid() where room=pin;
 end if;
 update private.dq_seats set seen=clock_timestamp() where room=pin and player=u returning * into seat;
 if r.begins is not null and not seat.done and not exists(select from public.custom_training_sessions where id=seat.run_id) then
  insert into public.custom_training_sessions(id,user_id,game,minutes,started_at,end_at)
   values(seat.run_id,u,r.task->>'game',(r.task->>'minutes')::int,r.begins,r.begins+make_interval(mins=>(r.task->>'minutes')::int))
   on conflict(id) do nothing;
 end if;
 select jsonb_agg(jsonb_build_object('name',p.profile_name,'seat',s.run_id,'me',s.player=u,
   'host',s.player=r.host,'ready',s.ready,'score',s.score,'done',s.done,
   'online',s.seen>now()-interval '10 seconds','stale',s.seen<now()-interval '30 seconds') order by s.joined)
 into players from private.dq_seats s join public.profiles p on p.id=s.player where s.room=pin;
 return jsonb_build_object('code',pin,'round',r.round_id,'task',r.task,'players',players,
   'begins',r.begins,'serverTime',clock_timestamp(),'host',r.host=u,'runId',seat.run_id);
end $$;
revoke all on function private.dq_training_room(text,text,jsonb) from public,anon;
grant execute on function private.dq_training_room(text,text,jsonb) to authenticated;
create function public.dq_training_room(action text,pin text,payload jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select private.dq_training_room(action,pin,payload);
$$;
revoke all on function public.dq_training_room(text,text,jsonb) from public,anon;
grant execute on function public.dq_training_room(text,text,jsonb) to authenticated;
