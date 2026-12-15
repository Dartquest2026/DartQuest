-- Client grants permit updating action only. Corrections write derived columns only.
create or replace trigger quick_play before insert or update of action on public.quick_duels
for each row execute function quick_internal.play();
create or replace trigger quick_visit_log before update of action on public.quick_duels
for each row execute function quick_internal.record_visit();

create function public.correct_x01(duel_id uuid, expected_revision int, entry_no int, new_points int)
returns public.quick_duels language plpgsql security definer set search_path='' as $$
declare g public.quick_duels; side int; delta int; n int; remaining int; log jsonb;
begin
 select * into strict g from public.quick_duels
 where id=duel_id and auth.uid() in (host,guest) and revision=expected_revision
 and status='playing' and changed>now()-interval '1 day' and cardinality(visit)=0 for update;
 side:=case when auth.uid()=g.host then 0 else 1 end;
 log:=g.leg_log;
 if entry_no is null or entry_no<0 or (log->entry_no->>'player')::int is distinct from side
 or new_points is null or new_points not between 0 and 180
 or new_points in (163,166,169,172,173,175,176,178,179)
 then raise exception 'Ungültige Korrektur'; end if;
 delta:=new_points-(log->entry_no->>'points')::int;
 log:=jsonb_set(log,array[entry_no::text],log->entry_no||jsonb_build_object('points',new_points,'bust',false));
 for n in entry_no..jsonb_array_length(log)-1 loop
   if (log->n->>'player')::int=side then
     remaining:=(log->n->>'rest')::int-delta;
     if remaining<2 or remaining>g.points then raise exception 'Ungültiger Rest'; end if;
     log:=jsonb_set(log,array[n::text,'rest'],to_jsonb(remaining));
   end if;
 end loop;
 update public.quick_duels set leg_log=log,scores[side+1]=remaining,revision=revision+1,
 changed=now(),last_play=g.names[side+1]||' · Korrektur auf '||new_points
 where id=g.id returning * into g;
 return g;
end $$;
revoke all on function public.correct_x01(uuid,int,int,int) from public,anon;
grant execute on function public.correct_x01(uuid,int,int,int) to authenticated;
