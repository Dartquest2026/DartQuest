do $$
declare ids uuid[]; g public.quick_duels;
begin
 select array_agg(id) into ids from (select id from public.profiles order by id limit 2) q;
 begin
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 set local role authenticated;
 insert into public.quick_duels(guest,points,legs_needed,sets_needed) values(ids[2],501,2,0) returning * into g;
 perform set_config('request.jwt.claim.sub',ids[2]::text,true);
 update public.quick_duels set action='accept' where id=g.id returning * into g;
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 select * into g from public.choose_x01_starter(g.id,g.revision,1);
 select * into g from public.quick_visit(g.id,g.revision,array['20:3','20:1','20:1']);
 perform set_config('request.jwt.claim.sub',ids[2]::text,true);
 begin
 perform public.correct_x01(g.id,g.revision,0,60);
 raise exception 'wrong owner' using errcode='22000';
 exception when raise_exception then null; end;
 select * into g from public.quick_visit(g.id,g.revision,array['20:3','20:1','20:1']);
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 select * into g from public.quick_visit(g.id,g.revision,array['20:3','20:1','20:1']);
 select * into g from public.correct_x01(g.id,g.revision,0,60);
 if g.scores is distinct from array[341,401] or jsonb_array_length(g.leg_log)<>3 or g.turn_no<>2 or g.leg_log#>>'{0,rest}'<>'441' then raise exception 'wrong result'; end if;
 begin
 perform public.correct_x01(g.id,g.revision-1,0,60);
 raise exception 'stale revision';
 exception when no_data_found then null; end;
 raise exception 'rollback' using errcode='Z0001';
 exception when sqlstate 'Z0001' then null;
 end;
end $$;
