do $$
declare ids uuid[]; g public.quick_duels;
begin
 select array_agg(id) into ids from (select id from public.profiles order by id limit 2) q;
 begin
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 set local role authenticated;
 insert into public.quick_duels(guest,points,legs_needed,sets_needed) values(ids[2],101,2,0) returning * into g;
 perform set_config('request.jwt.claim.sub',ids[2]::text,true);
 update public.quick_duels set action='accept' where id=g.id returning * into g;
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 select * into g from public.choose_x01_starter(g.id,g.revision,1);
 select * into g from public.quick_visit(g.id,g.revision,array['20:3','20:3']);
 begin
   perform public.quick_visit(g.id,g.revision-2,array['20:3','20:3']);
   raise exception 'duplicate accepted';
 exception when no_data_found then null;
 end;
 if g.leg_log->0->>'points' is distinct from '0' then raise exception 'bust';end if;
 perform set_config('request.jwt.claim.sub',ids[2]::text,true);
 select * into g from public.quick_visit(g.id,g.revision,array['17:3','25:2']);
 if g.previous_legs#>>'{0,visits,1,points}' is distinct from '101' or g.leg_log<>'[]'::jsonb or g.match_started is null then raise exception 'archive';end if;
 select * into g from public.quick_visit(g.id,g.revision,array['17:3','25:2']);
 if g.status is distinct from 'finished' or g.leg_log->0->>'darts' is distinct from '2' then raise exception 'checkout';end if;
 raise sqlstate 'P9999';
 exception when sqlstate 'P9999' then null;
 end;
end $$;
