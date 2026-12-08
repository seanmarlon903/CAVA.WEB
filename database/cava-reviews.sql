-- CAVA public customer reviews. Applied to CAVA_WEBSITE in CAVA web reviews.
create table public.cava_reviews (
  id uuid primary key default gen_random_uuid(),
  fragrance_id text not null check (fragrance_id ~ '^cava-(0[1-9]|[12][0-9]|30)$'),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);
create index cava_reviews_fragrance_date_idx on public.cava_reviews (fragrance_id, created_at desc, id desc);
alter table public.cava_reviews enable row level security;
revoke all on public.cava_reviews from public, anon, authenticated;
grant select on public.cava_reviews to anon, authenticated;
grant insert (fragrance_id, display_name, rating, comment) on public.cava_reviews to anon, authenticated;
create policy "Read public customer reviews" on public.cava_reviews for select to anon, authenticated using (true);
create policy "Submit valid customer reviews" on public.cava_reviews for insert to anon, authenticated
  with check (rating between 1 and 5 and char_length(btrim(display_name)) between 1 and 50 and char_length(comment) <= 1000 and fragrance_id ~ '^cava-(0[1-9]|[12][0-9]|30)$');
create view public.cava_review_summaries with (security_invoker = true) as
  select fragrance_id, count(*)::integer as review_count, round(avg(rating), 2) as average_rating
  from public.cava_reviews group by fragrance_id;
revoke all on public.cava_review_summaries from public, anon, authenticated;
grant select on public.cava_review_summaries to anon, authenticated;
-- Google-authenticated writes; existing guest reviews remain labelled as guest reviews.
create schema if not exists cava_private;
revoke all on schema cava_private from public, anon;
grant usage on schema cava_private to authenticated;

alter table public.cava_reviews add column user_id uuid references auth.users(id) on delete set null;
alter table public.cava_reviews add column identity_verified boolean not null default false;
create unique index cava_reviews_user_fragrance_idx on public.cava_reviews (user_id, fragrance_id) where user_id is not null;
create index cava_reviews_user_date_idx on public.cava_reviews (user_id, created_at desc);

drop policy if exists "Submit valid customer reviews" on public.cava_reviews;
revoke all on public.cava_reviews from anon, authenticated;
grant select (id, fragrance_id, display_name, rating, comment, created_at, identity_verified) on public.cava_reviews to anon, authenticated;

create table public.cava_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  request_id uuid not null,
  display_name text not null,
  email text not null,
  message text not null check (char_length(btrim(message)) between 10 and 4000),
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);
create index cava_inquiries_user_date_idx on public.cava_inquiries (user_id, created_at desc);
alter table public.cava_inquiries enable row level security;
revoke all on public.cava_inquiries from public, anon, authenticated;

create function cava_private.google_profile()
returns table (user_id uuid, email text, display_name text)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception using errcode='42501', message='Google sign-in is required.'; end if;
  return query
    select u.id, u.email::text,
      left(coalesce(nullif(btrim(i.identity_data->>'full_name'),''), nullif(btrim(i.identity_data->>'name'),''), split_part(u.email,'@',1)),50)
    from auth.users u join auth.identities i on i.user_id=u.id
    where u.id=auth.uid() and i.provider='google'
      and i.identity_data->>'email_verified'='true'
      and lower(i.identity_data->>'email')=lower(u.email)
      and u.email_confirmed_at is not null
    limit 1;
  if not found then raise exception using errcode='42501', message='A verified Google account is required.'; end if;
end;
$$;

create function cava_private.submit_review(p_fragrance_id text, p_rating integer, p_comment text)
returns table (id uuid, fragrance_id text, display_name text, rating smallint, comment text, created_at timestamptz, identity_verified boolean)
language plpgsql security definer set search_path = '' as $$
declare profile record;
begin
  select * into strict profile from cava_private.google_profile();
  if p_fragrance_id is null or p_fragrance_id !~ '^cava-(0[1-9]|[12][0-9]|30)$' or p_rating is null or p_rating not between 1 and 5 or char_length(coalesce(p_comment,''))>1000 then
    raise exception using errcode='22023', message='Invalid review.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(profile.user_id::text, 0));
  if exists(select 1 from public.cava_reviews r where r.user_id=profile.user_id and r.fragrance_id=p_fragrance_id) then
    raise exception using errcode='23505', message='You have already reviewed this fragrance.';
  end if;
  if exists(select 1 from public.cava_reviews r where r.user_id=profile.user_id and r.created_at>now()-interval '30 seconds') then
    raise exception using errcode='P0429', message='Please wait before posting another review.';
  end if;
  return query insert into public.cava_reviews as r (user_id,fragrance_id,display_name,rating,comment,identity_verified)
    values (profile.user_id,p_fragrance_id,profile.display_name,p_rating,btrim(coalesce(p_comment,'')),true)
    returning r.id,r.fragrance_id,r.display_name,r.rating,r.comment,r.created_at,r.identity_verified;
end;
$$;

create function public.submit_cava_review(p_fragrance_id text, p_rating integer, p_comment text default '')
returns table (id uuid, fragrance_id text, display_name text, rating smallint, comment text, created_at timestamptz, identity_verified boolean)
language sql security invoker set search_path = '' as $$
  select * from cava_private.submit_review(p_fragrance_id,p_rating,p_comment);
$$;

create function cava_private.my_review(p_fragrance_id text)
returns table (id uuid, fragrance_id text, display_name text, rating smallint, comment text, created_at timestamptz, identity_verified boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception using errcode='42501', message='Sign-in is required.'; end if;
  return query select r.id,r.fragrance_id,r.display_name,r.rating,r.comment,r.created_at,r.identity_verified
    from public.cava_reviews r where r.user_id=auth.uid() and r.fragrance_id=p_fragrance_id;
end;
$$;
create function public.get_my_cava_review(p_fragrance_id text)
returns table (id uuid, fragrance_id text, display_name text, rating smallint, comment text, created_at timestamptz, identity_verified boolean)
language sql security invoker set search_path = '' as $$
  select * from cava_private.my_review(p_fragrance_id);
$$;

create function cava_private.submit_inquiry(p_message text, p_request_id uuid)
returns table (id uuid, display_name text, email text, is_new boolean)
language plpgsql security definer set search_path = '' as $$
declare profile record; existing_id uuid; new_id uuid;
begin
  select * into strict profile from cava_private.google_profile();
  if p_request_id is null or p_message is null or char_length(btrim(p_message)) not between 10 and 4000 then
    raise exception using errcode='22023', message='Invalid inquiry.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(profile.user_id::text, 0));
  select q.id into existing_id from public.cava_inquiries q where q.user_id=profile.user_id and q.request_id=p_request_id;
  if existing_id is not null then
    return query select existing_id,profile.display_name,profile.email,false;
    return;
  end if;
  if (select count(*) from public.cava_inquiries q where q.user_id=profile.user_id and q.created_at>now()-interval '1 hour')>=3
    or exists(select 1 from public.cava_inquiries q where q.user_id=profile.user_id and q.created_at>now()-interval '30 seconds') then
    raise exception using errcode='P0429', message='Too many inquiries. Please try again later.';
  end if;
  insert into public.cava_inquiries (user_id,request_id,display_name,email,message)
    values (profile.user_id,p_request_id,profile.display_name,profile.email,btrim(p_message)) returning cava_inquiries.id into new_id;
  return query select new_id,profile.display_name,profile.email,true;
end;
$$;
create function public.submit_cava_inquiry(p_message text, p_request_id uuid)
returns table (id uuid, display_name text, email text, is_new boolean)
language sql security invoker set search_path = '' as $$
  select * from cava_private.submit_inquiry(p_message,p_request_id);
$$;

revoke all on function cava_private.google_profile() from public,anon,authenticated;
revoke all on function cava_private.submit_review(text,integer,text) from public,anon,authenticated;
revoke all on function cava_private.my_review(text) from public,anon,authenticated;
revoke all on function cava_private.submit_inquiry(text,uuid) from public,anon,authenticated;
grant execute on function cava_private.submit_review(text,integer,text), cava_private.my_review(text), cava_private.submit_inquiry(text,uuid) to authenticated;
revoke all on function public.submit_cava_review(text,integer,text), public.get_my_cava_review(text), public.submit_cava_inquiry(text,uuid) from public,anon,authenticated;
grant execute on function public.submit_cava_review(text,integer,text), public.get_my_cava_review(text), public.submit_cava_inquiry(text,uuid) to authenticated;
