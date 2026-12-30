-- feedback from the families to the person who runs the app
create table app.feedback(id bigint generated always as identity primary key, user_id uuid not null references auth.users on delete cascade, body text not null, at timestamptz not null default now());
create index on app.feedback(user_id);
-- who runs the app: insert into app.config values('operator','<login id>');
create function app.is_operator() returns boolean language sql stable security definer set search_path='' as
$$select coalesce((select value from app.config where key='operator')=auth.uid()::text,false)$$;
create function public.send_feedback(body text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();f uuid:=app.my_family();t text:=btrim(coalesce(send_feedback.body,''),E' \n\r\t');i bigint;
begin
  if f is null or t='' or length(t)>4000 then raise exception 'no'; end if;
  perform pg_advisory_xact_lock(hashtext('feedback'||me));
  if (select count(*) from app.feedback x where x.user_id=me and x.at>now()-interval '1 day')>=20 then raise exception 'too many'; end if;
  insert into app.feedback(user_id,body) values(me,t) returning id into i;
  insert into app.outbox(user_id,kind,ref,due,data)
    select l.user_id,'fb','fb:'||i,now(),jsonb_build_object('from',app.doc(f,'members',app.doc(f,'people',me::text)->>'member')->>'name','title',left(t,200))
    from app.logins l join app.config c on c.key='operator' and c.value=l.user_id::text where l.user_id<>me
    on conflict do nothing;
  if found then perform app.kick(); end if;
end$$;
-- everyone may ask, only the operator gets the list; others get null
create function public.read_feedback() returns jsonb language sql stable security definer set search_path='' as $$
  select case when app.is_operator() then(select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc),'[]') from(
    select b.at,b.body,u.email,app.doc(l.family,'members',app.doc(l.family,'people',b.user_id::text)->>'member')->>'name' as name
    from app.feedback b join auth.users u on u.id=b.user_id left join app.logins l on l.user_id=b.user_id order by b.at desc limit 200) x) end$$;
revoke execute on function app.is_operator(),public.send_feedback(text),public.read_feedback() from public,anon,authenticated;
grant execute on function public.send_feedback(text),public.read_feedback() to authenticated;
