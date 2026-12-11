create policy "dartquest_obs_profile_read"
on realtime.messages for select to authenticated
using (
  extension = 'broadcast'
  and (select realtime.topic()) = 'dartquest-obs:' || (select auth.uid())::text
);

create policy "dartquest_obs_profile_write"
on realtime.messages for insert to authenticated
with check (
  extension = 'broadcast'
  and (select realtime.topic()) = 'dartquest-obs:' || (select auth.uid())::text
);
