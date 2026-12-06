-- ListingPulse: lock down profiles/listings. Run ONCE in Supabase > SQL Editor.
-- The server (SUPABASE_SECRET_KEY) bypasses RLS, so it keeps working.
-- Assumes columns: profiles(id, email, credits, plan) and listings(id, user_id, name, marketplace, score, output, created_at).
-- Review first. Existing policies on these two tables are DROPPED and replaced.

alter table public.profiles enable row level security;
alter table public.listings enable row level security;

do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('profiles', 'listings')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Users may only READ their own rows. No insert/update/delete from the browser.
create policy "profiles: read own" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "listings: read own" on public.listings for select to authenticated using (auth.uid() = user_id);

revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.listings from anon, authenticated;

-- Create the profile (3 free credits) automatically at signup.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, credits, plan)
  values (new.id, new.email, 3, 'free')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Optional but recommended: speeds up the rate-limit counts.
create index if not exists listings_user_created_idx on public.listings (user_id, created_at desc);

-- Check afterwards: select * from pg_policies where tablename in ('profiles','listings');
