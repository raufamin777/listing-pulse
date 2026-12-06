-- ListingPulse referrals. Run ONCE in Supabase > SQL Editor (after security.sql).
-- Safe to re-run. Until you run it, the app works normally and the referral card/rewards simply stay hidden.

alter table public.profiles
  add column if not exists referral_code text unique,
  add column if not exists referred_by uuid,
  add column if not exists referral_rewarded boolean not null default false,
  add column if not exists referral_count integer not null default 0;

-- Give every existing user a code
update public.profiles
   set referral_code = substr(md5(random()::text || clock_timestamp()::text || id::text), 1, 10)
 where referral_code is null;

-- New signups get a code automatically (replaces the function from security.sql)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, credits, plan, referral_code)
  values (new.id, new.email, 3, 'free',
          substr(md5(random()::text || clock_timestamp()::text || new.id::text), 1, 10))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
