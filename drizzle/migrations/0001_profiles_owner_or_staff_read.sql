drop policy "Signed-in users can view profiles" on public.profiles;
create policy "Owner and staff read profiles" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));