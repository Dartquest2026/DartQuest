create index dq_rooms_host_idx on private.dq_rooms(host);
create index dq_rooms_expiry_idx on private.dq_rooms(expires);
create index dq_seats_player_idx on private.dq_seats(player);
create policy dq_rooms_rpc_only on private.dq_rooms as restrictive for all to anon,authenticated using (false) with check(false);
create policy dq_seats_rpc_only on private.dq_seats as restrictive for all to anon,authenticated using (false) with check(false);
