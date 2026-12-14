-- Requires at least four test profiles. All test writes run in a rolled-back subtransaction.
do $$
declare ids uuid[]; res jsonb; pin text; rd text; i int;
begin
 select array_agg(id) into ids from (select id from public.profiles limit 5) p;
 if cardinality(ids)<4 then raise exception 'not enough profiles'; end if;
 begin
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 set local role authenticated;
 res:=public.dq_training_room('create','', '{"game":"bulls-warm-up","minutes":5}');
 pin:=res->>'code';rd:=res->>'round';
 for i in 1..4 loop
  perform set_config('request.jwt.claim.sub',ids[i]::text,true);
  perform public.dq_training_room('join',pin,'{}');
  if i<4 then perform public.dq_training_room('ready',pin,jsonb_build_object('ready',true,'round',rd)); end if;
 end loop;
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 begin
 perform public.dq_training_room('start',pin,jsonb_build_object('round',rd));
 raise exception 'early start accepted';
 exception when others then if sqlerrm not like 'Mindestens%' then raise; end if; end;
 perform set_config('request.jwt.claim.sub',ids[4]::text,true);
 perform public.dq_training_room('ready',pin,jsonb_build_object('ready',true,'round',rd));
 begin
 perform public.dq_training_room('start',pin,jsonb_build_object('round',rd));raise exception 'guest started';
 exception when others then if sqlerrm not like 'Mindestens%' then raise; end if; end;
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 res:=public.dq_training_room('start',pin,jsonb_build_object('round',rd));
 if res->>'begins' is null then raise exception 'no start';end if;
 reset role;
 update private.dq_rooms set begins=now()-interval '10 seconds' where code=pin;
 set local role authenticated;
 for i in 1..4 loop
  perform set_config('request.jwt.claim.sub',ids[i]::text,true);
  res:=public.dq_training_room('score',pin,jsonb_build_object('round',rd,'score',25*i,'done',true));
 end loop;
 if (res#>>'{players,3,score}')::int<>100 or (res#>>'{players,0,score}')::int<>25 then raise exception 'scores';end if;
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 res:=public.dq_training_room('next',pin,jsonb_build_object('round',rd,'game','t20-combo','minutes',10));
 if res->>'round'=rd or (res#>>'{players,0,ready}')::bool then raise exception 'next failed';end if;
 raise exception using errcode='ZX001';
 exception when sqlstate 'ZX001' then null;
 end;
end $$; select '4 players, ready, guest blocked, results and rematch passed, rolled back' as status;
