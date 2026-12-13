create function public.quick_visit(duel_id uuid, expected_revision int, throws_in_visit text[])
returns setof public.quick_duels language plpgsql security invoker set search_path='' as $$
declare
  game public.quick_duels;
  dart text;
  rev int := expected_revision;
begin
  if coalesce(cardinality(throws_in_visit),0) not between 1 and 3 then
    raise exception 'Ungültige Aufnahme';
  end if;
  foreach dart in array throws_in_visit loop
    if dart is null or dart !~ '^[0-9]{1,2}:[0-3]$' then raise exception 'Ungültiger Dart'; end if;
    update public.quick_duels set action=dart
      where id=duel_id and revision=rev and status='playing'
      returning * into strict game;
    rev := game.revision;
  end loop;
  if cardinality(game.visit) <> 0 then raise exception 'Unvollständige Aufnahme'; end if;
  return next game;
end $$;
revoke all on function public.quick_visit(uuid,int,text[]) from public,anon;
grant execute on function public.quick_visit(uuid,int,text[]) to authenticated;
