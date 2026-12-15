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

 begin
 perform public.quick_visit(g.id,g.revision,array['17:3','25:2']);
 raise exception 'premature throw' using errcode='22000';
 exception when raise_exception then if sqlerrm<>'Startspieler noch nicht gewählt' then raise; end if; end;
 perform set_config('request.jwt.claim.sub',ids[2]::text,true);
 begin
 perform public.choose_x01_starter(g.id,g.revision,2);
 raise exception 'guest chose starter';
 exception when no_data_found then null; end;
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 select * into g from public.choose_x01_starter(g.id,g.revision,2);
 if g.turn_no<>2 or g.starter<>2 or not g.starter_chosen then raise exception 'starter';end if;
 begin
 perform public.choose_x01_starter(g.id,g.revision,1);
 raise exception 'duplicate';
 exception when no_data_found then null; end;
 perform set_config('request.jwt.claim.sub',ids[2]::text,true);
 select * into g from public.quick_visit(g.id,g.revision,array['17:3','25:2']);
 if g.turn_no<>1 or g.starter<>1 or not g.starter_chosen or g.legs[2]<>1 then raise exception 'rotation';end if;
 raise exception 'rollback' using errcode='Z0001';
 exception when sqlstate 'Z0001' then null;
 end;
end $$;
