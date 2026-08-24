-- The five sign-in accounts, created directly rather than through the auth
-- API because there is no mail provider configured: an account awaiting a
-- confirmation email can never sign in.
--
-- Passwords are 'RFW' + the person's first name, lowercased. They are
-- deliberately guessable and are a starting point for the testing period,
-- not a permanent arrangement.
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  -- Supabase's auth service reads these into non-nullable string fields.
  -- Leaving them NULL makes every sign-in fail with "converting NULL to
  -- string is unsupported", before the password is ever checked -- which is
  -- exactly what happened the first time these rows were inserted by hand.
  confirmation_token, recovery_token, email_change,
  email_change_token_new, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token
)
select
  gen_random_uuid(), '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', lower(p.email),
  crypt('RFW' || lower(split_part(p.name, ' ', 1)), gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('name', p.name),
  '', '', '', '', '', '', '', ''
from public.users p
where p.auth_user_id is null;

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data,
  created_at, updated_at, last_sign_in_at
)
select gen_random_uuid(), a.id, a.id::text, 'email',
       jsonb_build_object('sub', a.id::text, 'email', a.email, 'email_verified', true),
       now(), now(), now()
from auth.users a
where not exists (select 1 from auth.identities i where i.user_id = a.id);

update public.users p
set auth_user_id = a.id
from auth.users a
where lower(a.email) = lower(p.email) and p.auth_user_id is null;

-- Repair for accounts already created without them.
update auth.users set
  confirmation_token         = coalesce(confirmation_token, ''),
  recovery_token             = coalesce(recovery_token, ''),
  email_change               = coalesce(email_change, ''),
  email_change_token_new     = coalesce(email_change_token_new, ''),
  email_change_token_current = coalesce(email_change_token_current, ''),
  phone_change               = coalesce(phone_change, ''),
  phone_change_token         = coalesce(phone_change_token, ''),
  reauthentication_token     = coalesce(reauthentication_token, '');
