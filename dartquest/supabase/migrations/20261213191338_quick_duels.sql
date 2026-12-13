create table public.quick_duels (
 id uuid primary key default gen_random_uuid(),
 host uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 guest uuid not null references public.profiles(id) on delete cascade,
 check(host<>guest),
 names text[] not null,
 points int not null check(points in (101,170,201,301,501)),
 legs_needed int not null check(legs_needed between 1 and 99),
 sets_needed int not null check(sets_needed between 0 and 99),
 status text not null default 'waiting',
 revision int not null default 0,
 changed timestamptz not null default now(),
 action text not null default '',
 starter int not null default 1,
 turn_no int not null default 1,
 scores int[] not null,
 legs int[] not null default '{0,0}',
 sets int[] not null default '{0,0}',
 visit int[] not null default '{}',
 last_play text not null default ''
);
create index quick_host on public.quick_duels(host,changed desc);
create index quick_guest on public.quick_duels(guest,changed desc);
alter table public.quick_duels enable row level security;
revoke all on public.quick_duels from public,anon,authenticated;
grant select,insert(guest,points,legs_needed,sets_needed),update(action) on public.quick_duels to authenticated;
create policy participants on public.quick_duels for all to authenticated
using ((select auth.uid()) in (host,guest)) with check ((select auth.uid()) in (host,guest));

create schema if not exists quick_internal;
create function quick_internal.play() returns trigger language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); i int; s int; m int; rest int; won boolean:=false;
begin
 if u is null or (u<>new.host and u<>new.guest) then raise exception 'Kein Zugriff'; end if;
 if tg_op='INSERT' then
   if u<>new.host then raise exception 'Ungültiger Gastgeber'; end if;
   perform pg_advisory_xact_lock(hashtext(u::text));
   if (select count(*) from public.quick_duels where host=u and changed>now()-interval '1 minute')>=5
   or exists(select from public.quick_duels where host=u and guest=new.guest and status in ('waiting','playing') and changed>now()-interval '1 day')
   then raise exception 'Duell bereits offen oder zu viele Anfragen'; end if;
   new.names:=array[(select profile_name from public.profiles where id=u),(select profile_name from public.profiles where id=new.guest)];
   new.scores:=array[new.points,new.points];
   return new;
 end if;
 if old.status not in ('waiting','playing') or old.changed<now()-interval '1 day' then raise exception 'Partie beendet'; end if;
 new.revision:=old.revision+1;
 new.changed:=now();
 if new.action='close' then new.status:='closed'; return new; end if;
 if old.status='waiting' then
   if u<>old.guest or new.action<>'accept' then raise exception 'Einladung offen'; end if;
   new.status:='playing'; return new;
 end if;
 i:=old.turn_no;
 if u<> (case when i=1 then old.host else old.guest end) or new.action !~ '^(0:0|([1-9]|1[0-9]|20):[123]|25:[12])$' then raise exception 'Ungültiger Zug'; end if;
 s:=split_part(new.action,':',1)::int; m:=split_part(new.action,':',2)::int;
 rest:=old.scores[i]-s*m;
 new.last_play:=old.names[i]||' · '||case when s=0 then 'Miss' else m||' × '||s end;
 if rest<0 or rest=1 or (rest=0 and m<>2) then
   new.scores[i]:=old.scores[i]+coalesce(old.visit[1],0)+coalesce(old.visit[2],0);
   new.last_play:=new.last_play||' · Bust';
   new.turn_no:=3-i; new.visit:='{}';
 elsif rest=0 then
   new.visit:='{}'; new.legs[i]:=old.legs[i]+1;
   new.last_play:=new.last_play||' · Leg gewonnen';
   if new.legs[i]>=old.legs_needed then
     if old.sets_needed=0 then won:=true;
     else
       new.sets[i]:=old.sets[i]+1; new.legs:='{0,0}';
       new.last_play:=old.names[i]||' gewinnt das Set';
       won:=new.sets[i]>=old.sets_needed;
     end if;
   end if;
   if won then new.status:='finished'; new.scores[i]:=0;
   else new.starter:=3-old.starter; new.turn_no:=new.starter; new.scores:=array[old.points,old.points]; end if;
 else
   new.scores[i]:=rest; new.visit:=array_append(old.visit,s*m);
   if cardinality(new.visit)=3 then new.turn_no:=3-i; new.visit:='{}'; end if;
 end if;
 return new;
end $$;
revoke all on function quick_internal.play() from public,anon,authenticated;
create trigger quick_play before insert or update on public.quick_duels for each row execute function quick_internal.play();
