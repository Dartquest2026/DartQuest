-- Existing matches, including games resumed before the first throw, keep their turn.
alter table public.quick_duels add column starter_chosen boolean not null default true;
alter table public.quick_duels alter column starter_chosen set default false;

create function quick_internal.await_starter() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if old.status='playing' and not old.starter_chosen and new.action is distinct from 'close' then
   raise exception 'Startspieler noch nicht gewählt';
 end if;
 return new;
end $$;
revoke all on function quick_internal.await_starter() from public,anon,authenticated;
create trigger quick_await_starter before update of action on public.quick_duels
for each row execute function quick_internal.await_starter();

create function public.choose_x01_starter(duel_id uuid,expected_revision int,player_no int)
returns public.quick_duels language plpgsql security definer set search_path='' as $$
declare g public.quick_duels;
begin
 update public.quick_duels set starter_chosen=true,starter=player_no,turn_no=player_no,
 revision=revision+1,changed=now(),match_started=now()
 where id=duel_id and host=auth.uid() and status='playing' and not starter_chosen
 and revision=expected_revision and player_no in (1,2) and changed>now()-interval '1 day'
 and cardinality(visit)=0 and leg_log='[]'::jsonb
 returning * into strict g;
 return g;
end $$;
revoke all on function public.choose_x01_starter(uuid,int,int) from public,anon;
grant execute on function public.choose_x01_starter(uuid,int,int) to authenticated;
