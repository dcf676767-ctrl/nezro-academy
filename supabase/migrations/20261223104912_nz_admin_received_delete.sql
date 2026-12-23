create policy nz_admin_received_delete on public.messages for delete to authenticated
using (receiver_id = (select auth.uid()) and receiver_id = 'cc055cc7-0c49-44e4-a81b-bd3f7dc74f55'::uuid);
