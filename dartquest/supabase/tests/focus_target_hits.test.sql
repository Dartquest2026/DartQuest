begin;
do $test$
declare uid uuid; sid uuid; r jsonb; p jsonb; size integer;
begin
 select id into uid from public.profiles limit 1;
 perform set_config('request.jwt.claim.sub',uid::text,true);
 for size in 2..3 loop
  sid:=gen_random_uuid();
  insert into public.custom_training_sessions(id,user_id,game,minutes,started_at,end_at) values(sid,uid,'focus-switch',15,now()-interval '20 minutes',now()-interval '5 minutes');
  p:=case when size=2 then '{"focusSize":2,"focusAttempts":[{"kind":"single","fields":["S11","S14"],"rest":25,"hits":1,"targetHits":[false,true]}],"pausedMs":0}'::jsonb else '{"focusSize":3,"focusAttempts":[{"kind":"checkout","fields":["T19","S10","D16"],"rest":99,"hits":2,"targetHits":[true,false,true]}],"pausedMs":0}'::jsonb end;
  begin perform public.complete_custom_training(sid,jsonb_set(p,'{focusAttempts,0,targetHits}','[true]'::jsonb));raise exception 'Accepted wrong mask length';exception when others then if sqlerrm='Accepted wrong mask length' then raise;end if;end;
  begin perform public.complete_custom_training(sid,jsonb_set(p,'{focusAttempts,0,hits}','0'::jsonb));raise exception 'Accepted inconsistent hits';exception when others then if sqlerrm='Accepted inconsistent hits' then raise;end if;end;
  begin perform public.complete_custom_training(sid,jsonb_set(p,'{focusAttempts,0,targetHits,0}','1'::jsonb));raise exception 'Accepted nonboolean';exception when others then if sqlerrm='Accepted nonboolean' then raise;end if;end;
  r:=public.complete_custom_training(sid,p);
  if r->'payload'->'focusAttempts' is distinct from p->'focusAttempts' then raise exception 'Position hits not retained';end if;
  if r is distinct from public.complete_custom_training(sid,p) then raise exception 'Completion not idempotent';end if;
 end loop;
 if has_function_privilege('anon','public.complete_custom_training(uuid,jsonb)','execute') then raise exception 'Anonymous RPC exposed';end if;
end $test$;
rollback;
