begin;
do $test$
declare uid uuid; sid uuid; p jsonb; r jsonb; fields jsonb;
begin
 select id into uid from public.profiles limit 1;
 perform set_config('request.jwt.claim.sub',uid::text,true);
 for fields in select value from jsonb_array_elements('[ ["S20","S20","S20"], ["D16","T20","S18"], ["T19","D4","T18"], ["SB","T20","DB"] ]'::jsonb) loop
  sid:=gen_random_uuid();
  insert into public.custom_training_sessions(id,user_id,game,minutes,started_at,end_at) values(sid,uid,'focus-switch',15,now()-interval '20 minutes',now()-interval '5 minutes');
  p:=jsonb_build_object('focusVersion',2,'focusSize',3,'focusAttempts',jsonb_build_array(jsonb_build_object('kind','switch','fields',fields,'hits',2,'targetHits','[true,false,true]'::jsonb,'rest',(select sum(case when value#>>'{}'='SB' then 25 when value#>>'{}'='DB' then 50 else substring(value#>>'{}' from 2)::integer*case left(value#>>'{}',1) when 'S' then 1 when 'T' then 3 else 2 end end) from jsonb_array_elements(fields)))));
  begin perform public.complete_custom_training(sid,jsonb_set(p,'{focusAttempts,0,fields}','["D20","D16","S18"]'::jsonb));raise exception 'Accepted two doubles';exception when others then if sqlerrm='Accepted two doubles' then raise;end if;end;
  r:=public.complete_custom_training(sid,p);
  if r->'payload'->'focusAttempts' is distinct from p->'focusAttempts' or r->'payload'->'focusVersion'<>'2'::jsonb then raise exception 'Persistent results not retained';end if;
 end loop;
end $test$;
rollback;
