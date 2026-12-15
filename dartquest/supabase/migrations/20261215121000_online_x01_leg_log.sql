alter table public.quick_duels add column leg_log jsonb;
-- Existing active legs have unknown prior dart counts.
alter table public.quick_duels alter column leg_log set default '[]'::jsonb;
create function quick_internal.record_visit() returns trigger
language plpgsql security invoker set search_path='' as $$
declare
 i int := old.turn_no;
 start_rest int := old.scores[i]+coalesce(old.visit[1],0)+coalesce(old.visit[2],0);
begin
 if new.status='closed' then return new; end if;
 if old.status='waiting' or new.starter<>old.starter then
   new.leg_log:='[]';
 elsif cardinality(new.visit)=0 and old.leg_log is not null then
   new.leg_log:=old.leg_log||jsonb_build_array(jsonb_build_object(
    'player',i-1,'points',start_rest-new.scores[i],'rest',new.scores[i],
    'darts',case when new.status='finished' then cardinality(old.visit)+1 else 3 end,
    'bust',new.last_play like '% · Bust'));
 end if;
 return new;
end $$;
revoke all on function quick_internal.record_visit() from public, anon, authenticated;
-- Alphabetical order after quick_play, which validates the throw.
create trigger quick_visit_log before update on public.quick_duels
for each row execute function quick_internal.record_visit();
