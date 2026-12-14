-- Needs an existing friend pair and an unrelated test profile. The subtransaction is rolled back.
do $$
declare a uuid;b uuid;c uuid; res jsonb; token text; pin text; rd text;
begin
 select user_id_a,user_id_b into a,b from public.friendships f where not exists(select from public.quick_duels where host=f.user_id_a and guest=f.user_id_b and status in ('waiting','playing')) limit 1;
 select id into c from public.profiles p where id not in(a,b) and not exists(select from public.friendships where (user_id_a=a and user_id_b=p.id) or (user_id_a=p.id and user_id_b=a)) limit 1;
 if c is null then raise exception 'need test profiles'; end if;
 begin
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 res:=public.dq_training_room('open','',jsonb_build_object('friend',b));
 pin:=res->>'code';rd:=res->>'round';token:=res#>>'{invites,0,id}';
 if token is null then raise exception 'invite missing';end if;
 begin
 perform public.dq_training_room('invite',pin,jsonb_build_object('round',rd,'friend',c));
 raise exception 'nonfriend accepted';
 exception when others then if sqlerrm not like 'Nur Freunde%' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',c::text,true);
 begin
 perform public.dq_training_room('accept','',jsonb_build_object('id',token));raise exception 'wrong recipient';
 exception when others then if sqlerrm not like 'Raum nicht gefunden%' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if not public.dq_training_room('inbox','','{}') @> jsonb_build_array(jsonb_build_object('id',token)) then raise exception 'missing inbox';end if;
 perform public.dq_training_room('decline','',jsonb_build_object('id',token));
 if public.dq_training_room('inbox','','{}') @> jsonb_build_array(jsonb_build_object('id',token)) then raise exception 'decline failed';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.dq_training_room('cancel',pin,jsonb_build_object('round',rd,'id',token));
 res:=public.dq_training_room('invite',pin,jsonb_build_object('round',rd,'friend',b));
 token:=res#>>'{invites,0,id}';
 perform set_config('request.jwt.claim.sub',b::text,true);
 res:=public.dq_training_room('accept','',jsonb_build_object('id',token));
 if jsonb_array_length(res->'players')<>2 then raise exception 'accept failed';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 res:=public.dq_training_room('configure',pin,jsonb_build_object('round',rd,'game','t20-combo','minutes',10));
 if res#>>'{task,game}'<>'t20-combo' then raise exception 'configure failed';end if;
 res:=public.dq_training_room('duel',pin,jsonb_build_object('round',res->>'round','points',501,'legs',3,'sets',0));
 if res->>'duel' is null then raise exception 'duel missing';end if;
 raise exception using errcode='ZX001';
 exception when sqlstate 'ZX001' then null;
 end;
end $$;select 'invite, decline, accept, friend isolation, configure, duel OK (rolled back)' as status;
