begin;

create type public.watsen_review_status as enum ('pending','approved','rejected');

create table public.watsen_endorsements (
  id uuid primary key default gen_random_uuid(),
  status public.watsen_review_status not null default 'pending',
  display_name text not null check (char_length(display_name) between 1 and 80),
  relationship text not null check (relationship in
    ('Client','Colleague','Friend','Former manager / supervisor','Collaborator','Other')),
  message text not null check (char_length(message) between 1 and 2000),
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index watsen_reviews_queue on public.watsen_endorsements(status, created_at desc);
alter table public.watsen_endorsements enable row level security;
revoke all on public.watsen_endorsements from public, anon, authenticated;

-- Only the two narrowly scoped functions below are accessible to site visitors.
create function public.watsen_submit(p_name text,p_relationship text,p_message text,p_consent boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  author text := btrim(p_name);
  body text := btrim(p_message);
begin
  if p_consent is distinct from true or author is null or body is null
    or author !~ '[^[:space:]]' or body !~ '[^[:space:]]'
    or author ~ '[[:cntrl:]]' or char_length(author)>80 or char_length(body)>2000
    or p_relationship is null or p_relationship not in
      ('Client','Colleague','Friend','Former manager / supervisor','Collaborator','Other')
    then raise exception 'Invalid endorsement' using errcode='22023';
  end if;
  -- Serialize a short critical section so concurrent retries cannot duplicate a post.
  perform pg_advisory_xact_lock(483907251);
  if exists(select 1 from public.watsen_endorsements where created_at>now()-interval '10 minutes'
      and display_name=author and relationship=p_relationship and message=body) then return; end if;
  if (select count(*) from public.watsen_endorsements where created_at>now()-interval '1 minute') >= 30
    then raise exception 'Please try later' using errcode='PT429';
  end if;
  insert into public.watsen_endorsements(display_name,relationship,message)
    values(author,p_relationship,body);
end;
$$;

create function public.watsen_public()
returns table(display_name text,relationship text,message text)
language sql stable security definer set search_path = '' as $$
  select e.display_name,e.relationship,e.message
  from public.watsen_endorsements e
  where e.status='approved'
  order by e.created_at desc,e.id desc;
$$;
revoke all on function public.watsen_submit(text,text,text,boolean) from public,anon,authenticated;
revoke all on function public.watsen_public() from public,anon,authenticated;
grant execute on function public.watsen_submit(text,text,text,boolean) to anon,authenticated;
grant execute on function public.watsen_public() to anon,authenticated;
commit;
