-- a notification when somebody in the family adds an entry
create or replace function app.on_doc() returns trigger language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();r record;d timestamptz;n int:=0;k int;
begin
  if tg_op='UPDATE' and (new.family,new.col,new.id) is distinct from (old.family,old.col,old.id) then raise exception 'fixed'; end if;
  if new.data is not null and (jsonb_typeof(new.data)<>'object' or octet_length(new.data::text)>400000) then raise exception 'too large'; end if;
  -- the lock on this line keeps the numbers in the order in which changes become visible
  insert into public.pulse as p values(new.family,new.col,1) on conflict(family,col) do update set rev=p.rev+1 returning rev into new.rev;
  new.at:=now();
  if new.col like 'mail/%/box' then
    -- who gets a private message and when is only for the notification; it is taken out before saving
    if new.data?'_push' then
      if me is not null and new.col='mail/'||me||'/box' then
        d:=greatest(now(),coalesce(to_timestamp((new.data#>>'{_push,due}')::float8/1000),now()));
        insert into app.outbox(user_id,kind,ref,due,data)
          select l.user_id,'msg','msg:'||new.id,d,jsonb_build_object('from',app.doc(new.family,'members',app.doc(new.family,'people',me::text)->>'member')->>'name')
          from app.logins l where l.family=new.family and l.user_id<>me and new.data->'_push'->'to' ? l.user_id::text
          on conflict do nothing;
        get diagnostics n=row_count;if d>now() then n:=0; end if;
      end if;
      new.data:=new.data-'_push';
    end if;
    if new.data is null then delete from app.outbox where ref='msg:'||new.id and sent is null and user_id in(select user_id from app.logins where family=new.family); end if;
  elsif new.col='notes' and me is not null and jsonb_typeof(new.data->'m')='array' then
    insert into app.outbox(user_id,kind,ref,due,data)
      select l.user_id,'note','note:'||new.id,now(),jsonb_build_object('from',app.doc(new.family,'members',new.data->>'from')->>'name','title',app.doc(new.family,'events',new.data->>'ev')->>'title')
      from app.logins l where l.family=new.family and l.user_id<>me and new.data->'m' ? (app.doc(new.family,'people',l.user_id::text)->>'member')
      on conflict do nothing;
    get diagnostics n=row_count;
  -- a new entry: everyone else in the family hears of it. An upsert of an old one passes here as an insert first, hence the look-up;
  -- what is already over, and what is copied in without a login, stays quiet
  elsif new.col='events' and me is not null then
    if new.data is null then delete from app.outbox where ref='new:'||new.id and sent is null and user_id in(select user_id from app.logins where family=new.family);
    elsif tg_op='INSERT' and not exists(select 1 from public.docs where family=new.family and col=new.col and id=new.id)
      and (coalesce(new.data->>'repeat','none')<>'none' or coalesce(nullif(new.data->>'last',''),new.data->>'date')>=(select to_char(now() at time zone tz,'YYYY-MM-DD') from app.families where id=new.family)) then
      insert into app.outbox(user_id,kind,ref,due,data)
        select l.user_id,'new','new:'||new.id,now(),jsonb_build_object('from',app.doc(new.family,'members',app.doc(new.family,'people',me::text)->>'member')->>'name','title',new.data->>'title','date',new.data->>'date','start',case when coalesce(new.data->>'all','false')='true' then null else new.data->>'start' end)
        from app.logins l where l.family=new.family and l.user_id<>me
        on conflict do nothing;
      get diagnostics n=row_count;
    end if;
  end if;
  if n>0 then perform app.kick(); end if;
  return new;
end$$;
