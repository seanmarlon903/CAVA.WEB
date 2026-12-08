-- Apply after cava-reviews.sql. Preserve the existing REST and RPC interfaces.
begin;

alter table public.cava_reviews add column private_display_name text;
revoke all (private_display_name) on public.cava_reviews from public, anon, authenticated;

-- Stop if an unexpected table-level grant would expose the new private column.
do $$
begin
  if pg_catalog.has_column_privilege('anon', 'public.cava_reviews', 'private_display_name', 'SELECT')
    or pg_catalog.has_column_privilege('authenticated', 'public.cava_reviews', 'private_display_name', 'SELECT') then
    raise exception 'Public review roles can read private_display_name';
  end if;
end;
$$;

create function cava_private.mask_review_display_name(raw_name text)
returns text
language plpgsql immutable security invoker set search_path = '' as $$
declare
  parts text[];
  first_name text;
  last_initial text;
begin
  if raw_name is null or pg_catalog.strpos(raw_name, '@') > 0 then
    return 'Reviewer';
  end if;
  parts := pg_catalog.regexp_split_to_array(
    pg_catalog.btrim(pg_catalog.regexp_replace(raw_name, '[[:space:]]+', ' ', 'g')), ' '
  );
  first_name := parts[1];
  if first_name is null or first_name !~ '^[[:alpha:]][[:alpha:]''’.-]*$' then
    return 'Reviewer';
  end if;
  if pg_catalog.cardinality(parts) = 1 then
    return pg_catalog.left(first_name, 1) || '****';
  end if;
  last_initial := pg_catalog.left(parts[pg_catalog.cardinality(parts)], 1);
  if last_initial !~ '^[[:alpha:]]$' then
    return pg_catalog.left(first_name, 1) || '****';
  end if;
  return pg_catalog.left(first_name, 44) || ' ' || pg_catalog.left(pg_catalog.upper(last_initial), 1) || '****';
end;
$$;

create function cava_private.protect_review_display_name()
returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if old.private_display_name is not null and new.display_name = old.display_name then
      return new;
    end if;
  end if;
  new.private_display_name := new.display_name;
  new.display_name := cava_private.mask_review_display_name(new.display_name);
  return new;
end;
$$;

revoke all on function cava_private.mask_review_display_name(text),
  cava_private.protect_review_display_name() from public, anon, authenticated;

create trigger protect_review_display_name
before insert or update of display_name on public.cava_reviews
for each row execute function cava_private.protect_review_display_name();

-- Run the same trigger for existing reviews without changing ratings, dates or text.
update public.cava_reviews
set display_name = display_name
where private_display_name is null;

commit;
