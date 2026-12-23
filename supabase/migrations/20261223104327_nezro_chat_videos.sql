insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('nezro-videos','nezro-videos',false,26214400,array['video/mp4','video/webm','video/quicktime']);
alter table public.messages add column video_path text check (video_path is null or (sender_id is not null and receiver_id is not null and split_part(video_path,'/',1)=sender_id::text and split_part(video_path,'/',2)=receiver_id::text));
alter table public.community_messages add column video_path text check (video_path is null or (user_id is not null and split_part(video_path,'/',1)=user_id::text and split_part(video_path,'/',2)='community'));
create unique index messages_video_unique on public.messages(video_path) where video_path is not null;
create unique index community_video_unique on public.community_messages(video_path) where video_path is not null;
create policy nz_video_upload on storage.objects for insert to authenticated with check (
 bucket_id='nezro-videos' and split_part(name,'/',1)=(select auth.uid())::text
 and name ~ '^[0-9a-f-]{36}/(community|[0-9a-f-]{36})/[0-9a-f-]{36}\.(mp4|mov|webm)$'
 and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.statut='accepte'));
create policy nz_video_read on storage.objects for select to authenticated using (
 bucket_id='nezro-videos' and (owner_id=(select auth.uid())::text
 or exists(select 1 from public.messages m where m.video_path=objects.name and (select auth.uid()) in (m.sender_id,m.receiver_id))
 or exists(select 1 from public.community_messages c where c.video_path=objects.name)));
create policy nz_video_remove on storage.objects for delete to authenticated using (
 bucket_id='nezro-videos' and (owner_id=(select auth.uid())::text or
 (split_part(name,'/',2)='community' and (select auth.uid())='cc055cc7-0c49-44e4-a81b-bd3f7dc74f55'::uuid)));
notify pgrst,'reload schema';
