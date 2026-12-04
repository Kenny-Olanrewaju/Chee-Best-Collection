-- ==========================================================
-- CHEE-BEST: CHOOSE THE ADMIN ACCOUNT
-- Open Supabase > SQL Editor > New query, and run these steps in order.
-- The admin email never goes in any website file.
-- ==========================================================

-- STEP 1. Set the one email that is allowed to be admin.
-- (Already done for chideborah321@gmail.com. Re-run only to change the admin.)
insert into public.admin_email_allowlist (email)
values (lower(btrim('chideborah321@gmail.com')))
on conflict (singleton) do update set email = excluded.email;

-- STEP 2. The owner signs up on the website with that same email and
-- confirms it from the email Supabase sends. (Sign-up arrives in Stage 6.)

-- STEP 3. Make that confirmed account the admin.
select public.bootstrap_first_admin('chideborah321@gmail.com');

-- ----------------------------------------------------------
-- CHANGING THE ADMIN LATER (for example from your test email to the client's)
-- 1) Remove the current admin:
--      delete from public.user_roles
--       where role_id = (select id from public.roles where key = 'admin');
-- 2) Run STEP 1 to STEP 3 again with the new email.
-- ----------------------------------------------------------
