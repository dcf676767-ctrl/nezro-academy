-- Nezro Academy • Réactions aux messages de la communauté
-- Cette migration ne modifie ni les messages ni les réactions du chat privé.
create table public.nezro_community_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.community_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('🔥','❤️','👏','😂','👍','🎉','🚀','💪','👀','😮','💯','🙏')),
  unique (message_id, user_id, emoji)
);
create index nezro_reactions_user_idx on public.nezro_community_reactions(user_id);

alter table public.nezro_community_reactions enable row level security;
revoke all on public.nezro_community_reactions from public, anon, authenticated;
grant select, insert, delete on public.nezro_community_reactions to authenticated;

create policy "Lire les réactions des messages accessibles"
  on public.nezro_community_reactions for select to authenticated using (
    exists (select 1 from public.community_messages m where m.id = nezro_community_reactions.message_id)
  );
create policy "Ajouter sa réaction"
  on public.nezro_community_reactions for insert to authenticated with check (
    user_id = (select auth.uid()) and
    exists (select 1 from public.community_messages m where m.id = nezro_community_reactions.message_id)
  );
create policy "Retirer sa réaction"
  on public.nezro_community_reactions for delete to authenticated using (
    user_id = (select auth.uid()) and
    exists (select 1 from public.community_messages m where m.id = nezro_community_reactions.message_id)
  );
alter publication supabase_realtime add table public.nezro_community_reactions;
notify pgrst, 'reload schema';
