-- Run in Supabase SQL Editor after migration. No test data persists.
begin;
set local role anon;
select public.watsen_submit('Test only','Other','Watsen QA transaction 50861',true);
select public.watsen_submit('Test only','Other','Watsen QA transaction 50861',true);
do $$
begin
 if exists(select from public.watsen_public() where message='Watsen QA transaction 50861')
 then raise exception 'pending message exposed'; end if;
 begin
  update public.watsen_endorsements set status='approved' where message='Watsen QA transaction 50861';
  raise exception 'anonymous moderation allowed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$
begin
 if (select count(*) from public.watsen_endorsements where message='Watsen QA transaction 50861')<>1
 then raise exception 'submission or duplicate check failed'; end if;
 update public.watsen_endorsements set status='approved' where message='Watsen QA transaction 50861';
 if not exists(select from public.watsen_public() where message='Watsen QA transaction 50861')
 then raise exception 'approved message missing'; end if;
 update public.watsen_endorsements set status='rejected' where message='Watsen QA transaction 50861';
 if exists(select from public.watsen_public() where message='Watsen QA transaction 50861')
 then raise exception 'withdrawal failed'; end if;
end $$;
rollback;
