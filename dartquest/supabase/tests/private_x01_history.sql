do $$
declare ids uuid[];
begin
 select array_agg(id) into ids from (select id from public.profiles limit 2) q;
 if cardinality(ids)<2 then raise exception 'need test profiles';end if;
 begin
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 set local role authenticated;
 insert into public.x01_local_results values(ids[1],'1234567890123456',now(),501,'{A,B}',0,'{3,1}',false,'{"legs":[{}],"partial":false}');
 if not exists(select from public.x01_history where id='1234567890123456' and owner=ids[1]) then raise exception 'missing report';end if;
 perform set_config('request.jwt.claim.sub',ids[2]::text,true);
 if exists(select from public.x01_history where owner=ids[1]) or exists(select from public.x01_local_results where owner=ids[1]) then raise exception 'wrong owner'; end if;
 begin
 insert into public.x01_local_results values(ids[1],'1234567890123457',now(),501,'{A,B}',0,'{3,1}',false,'{"legs":[{}]}');
 raise exception 'wrong insert';
 exception when insufficient_privilege then null;
 end;
 raise sqlstate 'P9999';
 exception when sqlstate 'P9999' then null;
 end;
end $$;
