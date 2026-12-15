alter table public.quick_duels
 add column previous_legs jsonb,
 add column match_started timestamptz;
create or replace function quick_internal.record_visit() returns trigger
language plpgsql security invoker set search_path='' as $$
declare
 i int := old.turn_no;
 start_rest int := old.scores[i]+coalesce(old.visit[1],0)+coalesce(old.visit[2],0);
 leg_end boolean := new.starter<>old.starter or new.status='finished';
 logged jsonb;
begin
 if new.status='closed' then return new; end if;
 if old.status='waiting' then
   new.leg_log:='[]';
   new.previous_legs:='[]';
   new.match_started:=new.changed;
   return new;
 end if;
 if cardinality(new.visit)<>0 then return new; end if;
 if old.leg_log is not null then
   logged:=old.leg_log||jsonb_build_array(jsonb_build_object(
    'player',i-1,'points',case when leg_end then start_rest else start_rest-new.scores[i] end,
    'rest',case when leg_end then 0 else new.scores[i] end,
    'darts',case when leg_end then cardinality(old.visit)+1 else 3 end,
    'bust',new.last_play like '% · Bust'));
 end if;
 if new.starter<>old.starter then
   new.previous_legs:=coalesce(old.previous_legs,'[]')||jsonb_build_array(jsonb_build_object(
     'starter',old.starter-1,'winner',i-1,'visits',logged));
   new.leg_log:='[]';
 else new.leg_log:=logged;
 end if;
 return new;
end $$;
revoke all on function quick_internal.record_visit() from public, anon, authenticated;
