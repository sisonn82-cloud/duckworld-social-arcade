-- Promote the parent-confirmed Duck account to the initial platform administrator.
-- This migration is idempotent and targets one exact authenticated user UUID.
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where id = '7f68fc63-12a2-4e5e-a251-d9c047f12cb6'::uuid
on conflict (user_id, role) do nothing;
