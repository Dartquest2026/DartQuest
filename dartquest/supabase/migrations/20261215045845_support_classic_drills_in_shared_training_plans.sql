create or replace function private.dq_training_room(action text, pin text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); r private.dq_rooms; seat private.dq_seats; players jsonb;
 cfg jsonb; game text; mins integer; target integer; route jsonb; next_host uuid; friend uuid; duel_id uuid; invitations jsonb; todo jsonb; entry jsonb; n int; total int; msg text;
begin
 if u is null or not exists(select 1 from public.profiles where id=u) then raise exception 'Profil erforderlich'; end if;
 if action='social' then
  insert into private.dq_presence values(u,now()) on conflict(player) do update set seen=now() where private.dq_presence.seen<now()-interval '12 seconds';
  return jsonb_build_object('online',coalesce((select jsonb_agg(p.player) from private.dq_presence p where seen>now()-interval '35 seconds' and exists(
    select from public.friendships f where (f.user_id_a=u and f.user_id_b=p.player) or (f.user_id_b=u and f.user_id_a=p.player))),'[]'::jsonb),
    'invites',private.dq_training_room('inbox','', '{}'::jsonb),
    'duels',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'name',q.names[1],'points',q.points)) from public.quick_duels q where guest=u and status='waiting' and changed>now()-interval '1 day' and not exists(select from private.dq_rooms d where d.duel=q.id)),'[]'::jsonb),
    'saves',coalesce((select jsonb_agg(jsonb_build_object('code',d.code,'game',d.task->>'game','score',s.score,'level',s.stage,'level',s.stage,'goal',d.task->'goal','coop',d.task->'coop') order by s.seen desc)
      from private.dq_seats s join private.dq_rooms d on d.code=s.room where s.player=u and d.expires>now() and d.task?'goal' and d.victor is null),'[]'::jsonb));
 end if;
 if action='inbox' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',p.profile_name,'game',d.task->>'game') order by i.sent_at desc)
   from private.dq_invitations i join private.dq_rooms d on i.room=d.code and d.host=i.sender
   join public.profiles p on p.id=i.sender
   where i.recipient=u and not i.declined and i.sent_at>now()-interval '15 minutes'
    and d.begins is null and d.duel is null and d.expires>now()
    and exists(select from public.friendships f where (f.user_id_a=u and f.user_id_b=i.sender) or (f.user_id_b=u and f.user_id_a=i.sender))
    and (select count(*) from private.dq_seats where room=i.room)<4),'[]'::jsonb);
 elsif action='decline' then
  update private.dq_invitations set declined=true where id=(payload->>'id')::uuid and recipient=u;
  return '{}'::jsonb;
 elsif action='accept' then
  select room into pin from private.dq_invitations where id=(payload->>'id')::uuid and recipient=u;
 end if;
 if action in ('create','next','configure') then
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
 if action='open' then cfg:='{"game":"lobby","minutes":10}'::jsonb; end if;
 if action in ('create','open') then
  delete from private.dq_rooms where expires<now();
  if (select count(*) from private.dq_rooms where host=u)>=20 then raise exception 'Bitte zuerst einen Raum verlassen'; end if;
  pin:=upper(left(replace(gen_random_uuid()::text,'-',''),10));
  insert into private.dq_rooms(code,host,task) values(pin,u,cfg);
 end if;
 select * into r from private.dq_rooms where code=pin and expires>now() for update;
 if not found then raise exception 'Raum nicht gefunden oder abgelaufen'; end if;
 if action='accept' then
  if not exists(select from private.dq_invitations i where i.id=(payload->>'id')::uuid and i.room=pin and i.recipient=u
   and i.sender=r.host and not i.declined and i.sent_at>now()-interval '15 minutes'
   and exists(select from public.friendships f where (f.user_id_a=u and f.user_id_b=i.sender) or (f.user_id_b=u and f.user_id_a=i.sender)))
    then raise exception 'Einladung abgelaufen oder zurückgezogen'; end if;
 end if;
 if r.duel is not null and exists(select 1 from public.quick_duels q where q.id=r.duel and (q.status in ('finished','closed') or q.changed<now()-interval '1 day')) then
  update private.dq_rooms set duel=null where code=pin returning * into r;
 end if;
 if action in ('join','create','open','accept') and not exists(select from private.dq_seats where room=pin and player=u) then
  if r.begins is not null or r.duel is not null then raise exception 'Spiel läuft bereits'; end if;
  if (select count(*) from private.dq_seats where room=pin)>=4 then raise exception 'Raum ist voll'; end if;
  insert into private.dq_seats(room,player) values(pin,u);
  delete from private.dq_invitations where room=pin and recipient=u;
 end if;
 select * into seat from private.dq_seats where room=pin and player=u;
 if not found then raise exception 'Keine Teilnahme an diesem Raum'; end if;
 if action='chat' then
  msg:=btrim(left(payload->>'text',280));
  if coalesce(msg,'')='' then raise exception 'Leere Nachricht'; end if;
  if exists(select from jsonb_array_elements(r.messages) v where v->>'seat'=seat.run_id::text and (v->>'at')::timestamptz>now()-interval '1 second') then raise exception 'Bitte kurz warten';end if;
  update private.dq_rooms set messages=(case when jsonb_array_length(messages)>=40 then messages-0 else messages end) ||
    jsonb_build_array(jsonb_build_object('seat',seat.run_id,'name',(select profile_name from public.profiles where id=u),'at',clock_timestamp(),'text',msg)) where code=pin returning * into r;
 end if;
 if action='leave' then
  delete from private.dq_invitations where room=pin and sender=u;
  delete from private.dq_seats where room=pin and player=u;
  if r.host=u then
   select player into next_host from private.dq_seats where room=pin order by seen desc limit 1;
   if next_host is null then delete from private.dq_rooms where code=pin;
   else update private.dq_rooms set host=next_host where code=pin; end if;
  end if;
  return '{}'::jsonb;
 end if;
 if action in ('ready','start','next','remove','score','plan','advance','campaign','stars','resetroom','configure','duel','invite','cancel') and (payload->>'round') is distinct from r.round_id::text then
  raise exception 'Runde hat gewechselt'; end if;
 if r.duel is not null and action not in ('sync','join') then raise exception 'Duell läuft bereits';end if;
 if action='invite' or (action='open' and payload->>'friend' is not null) then
  friend:=(payload->>'friend')::uuid;
  if r.host<>u or r.begins is not null or not exists(select from public.friendships f where
    (f.user_id_a=u and f.user_id_b=friend) or (f.user_id_b=u and f.user_id_a=friend)) then raise exception 'Nur Freunde können eingeladen werden';end if;
  if exists(select from private.dq_seats where room=pin and player=friend) then raise exception 'Bereits im Raum';end if;
  if (select count(*) from private.dq_seats where room=pin)>=4 then raise exception 'Raum ist voll';end if;
  if exists(select from private.dq_invitations where sender=u and recipient=friend and sent_at>now()-interval '30 seconds') then raise exception 'Bitte kurz warten, bevor du erneut einlädst';end if;
  insert into private.dq_invitations(room,sender,recipient) values(pin,u,friend)
    on conflict(room,recipient) do update set sent_at=now(),declined=false,id=gen_random_uuid(),sender=u;
 elsif action='cancel' and r.host=u then
  delete from private.dq_invitations where room=pin and id=(payload->>'id')::uuid;
 elsif action in ('plan','campaign','advance','resetroom') then
  if r.host<>u or (r.begins is not null and exists(select from private.dq_seats where room=pin and not done)) then raise exception 'Nur der Gastgeber kann zwischen den Runden wechseln';end if;
  n:=0;todo:='[]';
  if action='plan' then
   if jsonb_typeof(payload->'plan') is distinct from 'array' or jsonb_array_length(payload->'plan') not between 1 and 30 then raise exception '1 bis 30 Übungen auswählen';end if;
   for entry in select value from jsonb_array_elements(payload->'plan') loop
    game:=entry->>'id'; mins:=case when game='around-the-clock' then 0 else (entry->>'minutes')::int end;
    target:=coalesce((entry->>'favoriteDouble')::int,16);
    route:=coalesce(entry->'route','[16,8,4]'::jsonb);
    if game in ('201','bull-finisher','random-checkouts') then
     cfg:=entry->'configuration';
     if jsonb_typeof(cfg) is distinct from 'object' or octet_length(cfg::text)>450 or not coalesce(case game
      when '201' then (cfg->>'dartLimit')::int in (9,12,15,18) and (cfg->>'successGoal')::int in (5,10,20)
      when 'bull-finisher' then (cfg->>'pointsGoal')::int in (10,20)
      else (cfg->>'maxVisits')::int between 1 and 3 and (cfg->>'from')::int between 2 and (cfg->>'to')::int and (cfg->>'to')::int<=170
        and (cfg->>'minutes')::int in (10,15,20) and (cfg->>'targetCheckoutCount')::int between 1 and 200 and cfg->>'goalType' in ('time','checkoutCount')
      end,false) then raise exception 'Übungseinstellungen prüfen';end if;
     todo:=todo||jsonb_build_array(jsonb_build_object('game',game,'configuration',cfg));
     continue;
    end if;
    if game is null or game not in ('bulls-warm-up','t20-combo','triple-20-19-18-combo','favorite-double','double-route','around-the-clock','focus-switch')
      or mins is null or (game<>'around-the-clock' and mins not in (5,10,15)) or target not in (20,18,16,12,10,8,6,4,2,1) or route not in ('[16,8,4]'::jsonb,'[20,10,5]'::jsonb,'[12,6,3]'::jsonb,'[4,2,1]'::jsonb) then raise exception 'Ungültige Übung';end if;
    todo:=todo||jsonb_build_array(jsonb_build_object('game',game,'minutes',mins,'route',route,'favoriteDouble',target,'includeBull',coalesce((entry->>'includeBull')::boolean,false)));
   end loop;
   cfg:=todo->0;
  elsif action='advance' then
   if r.begins is null or r.step+1>=jsonb_array_length(r.itinerary) then raise exception 'Keine weitere Übung';end if;
   n:=r.step+1;todo:=r.itinerary;cfg:=todo->n;
  elsif action='campaign' then
   game:=payload->>'game'; target:=(payload->>'goal')::int;
   if game is null or game not in ('standard','checkout','rival','camera','clock') or target is null or target not between 1 and 300 then raise exception 'Kampagne oder Sternziel ungültig';end if;
   cfg:=jsonb_build_object('game',game,'goal',target,'difficulty',greatest(1,least(5,(payload->>'difficulty')::int)),'coop',coalesce((payload->>'coop')::boolean,false));
  else cfg:='{"game":"lobby","minutes":10}'; end if;
  update private.dq_rooms set task=cfg,step=n,itinerary=todo,victor=null,begins=null,round_id=gen_random_uuid(),expires=case when cfg?'goal' then 'infinity'::timestamptz else now()+interval '3 hours' end where code=pin returning * into r;
  update private.dq_seats set stage=1,score=0,done=false,ready=false,run_id=gen_random_uuid() where room=pin;
 elsif action='stars' then
  n:=(payload->>'stars')::int;
  if r.begins is null or now()<r.begins or not (r.task?'goal') or r.victor is not null or n is null or n not between 1 and 4 or (payload->>'level')::int is distinct from seat.stage then raise exception 'Level wurde bereits gewertet oder die Runde ist beendet';end if;
  update private.dq_seats set score=score+n,stage=stage+1 where room=pin and player=u returning * into seat;
  if (r.task->>'coop')::boolean then select sum(score) into total from private.dq_seats where room=pin; else total:=seat.score; end if;
  if total>=(r.task->>'goal')::int then
    update private.dq_rooms set victor=case when (task->>'coop')::boolean then 'Team' else (select profile_name from public.profiles where id=u) end,expires=now()+interval '24 hours' where code=pin returning * into r;
    update private.dq_seats set done=true where room=pin;
  end if;
 elsif action='configure' then
  if r.host<>u or r.begins is not null then raise exception 'Nur der Gastgeber kann die Übung auswählen';end if;
  update private.dq_rooms set task=cfg,itinerary='[]',step=0,expires=now()+interval '3 hours',round_id=gen_random_uuid() where code=pin returning * into r;
  update private.dq_seats set ready=false where room=pin;
 elsif action='duel' then
  if r.host<>u or r.begins is not null or (select count(*) from private.dq_seats where room=pin)<>2 then raise exception 'Ein Duell benötigt zwei Spieler'; end if;
  select player into friend from private.dq_seats where room=pin and player<>u;
  insert into public.quick_duels(host,guest,points,legs_needed,sets_needed) values(u,friend,(payload->>'points')::int,(payload->>'legs')::int,(payload->>'sets')::int) returning id into duel_id;
  update private.dq_rooms set duel=duel_id,round_id=gen_random_uuid() where code=pin returning * into r;
  update private.dq_seats set ready=false where room=pin;
  delete from private.dq_invitations where room=pin;
 elsif action in ('ready','start') and r.task->>'game'='lobby' then raise exception 'Zuerst eine Übung auswählen';
 elsif action='ready' and r.begins is null then
  update private.dq_seats set ready=coalesce((payload->>'ready')::boolean,false) where room=pin and player=u;
 elsif action='remove' and r.host=u then
  delete from private.dq_seats where room=pin and player<>u and run_id::text=payload->>'seat'
    ;
 elsif action='start' then
  if r.host<>u or r.begins is not null or (select count(*) from private.dq_seats where room=pin)<2
    or exists(select from private.dq_seats where room=pin and (not ready or seen<now()-interval '10 seconds'))
   then raise exception 'Mindestens zwei Spieler und alle bereit erforderlich'; end if;
  delete from private.dq_invitations where room=pin;
  update private.dq_rooms set begins=clock_timestamp()+interval '6 seconds' where code=pin returning * into r;
 elsif action='score' and not (r.task?'goal') and now()>=r.begins and not seat.done then
  update private.dq_seats set score=greatest(0,least(999999,(payload->>'score')::int)),
    done=coalesce((payload->>'done')::boolean,false) where room=pin and player=u;
 elsif action='next' then
  if r.host<>u or r.begins is null or exists(select from private.dq_seats where room=pin and not done)
    then raise exception 'Bitte auf alle Ergebnisse warten'; end if;
  update private.dq_rooms set begins=null,task=cfg,itinerary='[]',step=0,victor=null,round_id=gen_random_uuid(),expires=now()+interval '3 hours' where code=pin returning * into r;
  update private.dq_seats set ready=false,score=0,done=false,run_id=gen_random_uuid() where room=pin;
 end if;
 update private.dq_seats set seen=clock_timestamp() where room=pin and player=u returning * into seat;
 if r.begins is not null and not (r.task?'configuration') and not (r.task?'goal') and not seat.done and not exists(select from public.custom_training_sessions where id=seat.run_id) then
  insert into public.custom_training_sessions(id,user_id,game,minutes,started_at,end_at)
   values(seat.run_id,u,r.task->>'game',(r.task->>'minutes')::int,r.begins,r.begins+make_interval(mins=>(r.task->>'minutes')::int))
   on conflict(id) do nothing;
 end if;
 select jsonb_agg(jsonb_build_object('name',p.profile_name,'friendId',case when r.host=u then s.player end,'seat',s.run_id,'me',s.player=u,
   'host',s.player=r.host,'ready',s.ready,'score',s.score,'done',s.done,
   'online',s.seen>now()-interval '10 seconds','stale',s.seen<now()-interval '30 seconds') order by s.joined)
 into players from private.dq_seats s join public.profiles p on p.id=s.player where s.room=pin;
 if r.host=u then
  select jsonb_agg(jsonb_build_object('id',id,'friend',recipient,'declined',declined)) into invitations
  from private.dq_invitations where room=pin and sent_at>now()-interval '15 minutes';
 end if;
 return jsonb_build_object('plan',r.itinerary,'step',r.step,'chat',r.messages,'winner',r.victor,'duel',r.duel,'invites',coalesce(invitations,'[]'::jsonb),'code',pin,'round',r.round_id,'task',r.task,'players',players,
   'begins',r.begins,'serverTime',clock_timestamp(),'host',r.host=u,'runId',seat.run_id);
end $$;
