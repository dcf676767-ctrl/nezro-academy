-- Interdire les accès anonymes et conserver les opérations utilisées par les deux fils.
revoke all on public.messages, public.message_reactions, public.community_messages from public, anon;
revoke update, truncate, references, trigger on public.messages, public.message_reactions, public.community_messages from authenticated;

-- Les règles permissives se cumulent par OU. Seules les politiques redondantes
-- qui autorisaient toute lecture et toute insertion sont retirées.
alter policy "Voir ses messages" on public.messages to authenticated
  using ((select auth.uid()) in (sender_id, receiver_id));
alter policy "Envoyer message" on public.messages to authenticated
  with check ((select auth.uid()) = sender_id);
alter policy "Suppression ses propres messages" on public.messages to authenticated
  using ((select auth.uid()) = sender_id);
drop policy "Lecture messages" on public.messages;
drop policy "Insertion messages" on public.messages;
alter policy "Update messages" on public.messages to authenticated using (false) with check (false);

alter policy "Lecture publique reactions" on public.message_reactions to authenticated
  using (exists (select 1 from public.messages m where m.id = message_reactions.message_id
                 and (select auth.uid()) in (m.sender_id, m.receiver_id)));
alter policy "Lecture publique reactions" on public.message_reactions rename to "Lecture des réactions du duo";
alter policy "Insertion ses propres reactions" on public.message_reactions to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.messages m where m.id = message_reactions.message_id
      and (select auth.uid()) in (m.sender_id,m.receiver_id)
  ));
alter policy "Suppression ses propres reactions" on public.message_reactions to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.messages m where m.id = message_reactions.message_id
      and (select auth.uid()) in (m.sender_id,m.receiver_id)
  ));

alter policy "Lecture pour membres" on public.community_messages to authenticated using (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.statut='accepte')
);
alter policy "Ecriture pour membres" on public.community_messages to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.statut='accepte'
  )
);
alter policy "Admin peut supprimer" on public.community_messages to authenticated
  using ((select auth.uid()) = 'cc055cc7-0c49-44e4-a81b-bd3f7dc74f55'::uuid);

alter publication supabase_realtime add table public.community_messages, public.message_reactions;
notify pgrst, 'reload schema';
