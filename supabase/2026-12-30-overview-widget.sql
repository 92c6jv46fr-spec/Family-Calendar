-- weekdays in a weekly series, number of today's entries, morning overview, widget
create or replace function app.starts(e jsonb,d date) returns boolean language plpgsql immutable set search_path='' as $$
declare a date;
begin
  a:=(e->>'date')::date;
  if d<a or coalesce(e->'skip','[]'::jsonb) ? d::text then return false; end if;
  return case e->>'repeat' when 'daily' then true
    when 'weekly' then case when jsonb_typeof(e->'days')='array' and jsonb_array_length(e->'days')>0 then e->'days' @> to_jsonb(extract(dow from d)::int) else extract(dow from a)=extract(dow from d) end
    when 'monthly' then extract(day from a)=extract(day from d)
    when 'yearly' then to_char(a,'MMDD')=to_char(d,'MMDD')
    else a=d end;
exception when others then return false;
end$$;
-- is entry e on day d, also in the middle of several days?
create function app.on_day(e jsonb,d date) returns boolean language plpgsql immutable set search_path='' as $$
begin
  if coalesce(e->>'repeat','none')='none' then
    return d between (e->>'date')::date and greatest((e->>'date')::date,coalesce(nullif(e->>'last',''),e->>'date')::date) and not coalesce(e->'skip','[]'::jsonb) ? d::text;
  end if;
  return app.starts(e,d);
exception when others then return false;
end$$;
create function app.day_list(f uuid,d date) returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('title',e.data->>'title','all',s.x='','start',s.x,'end',case when s.x<>'' then e.data->>'end' end,'long',coalesce(e.data->>'repeat','none')='none' and coalesce(e.data->>'last','')>(e.data->>'date'),
    'who',(select coalesce(jsonb_agg(m.data->>'color' order by (m.data->>'order')::float8),'[]') from public.docs m where m.family=f and m.col='members' and m.data is not null and jsonb_typeof(e.data->'who')='array' and e.data->'who' ? m.id)) order by s.x,e.data->>'title'),'[]')
  from public.docs e cross join lateral(select case when coalesce(e.data->>'all','false')='true' then '' else coalesce(e.data->>'start','') end x) s
  where e.family=f and e.col='events' and e.data is not null and app.on_day(e.data,d)$$;
create function app.today_count(f uuid) returns int language sql stable security definer set search_path='' as
$$select count(*)::int from public.docs e join app.families x on x.id=e.family where e.family=f and e.col='events' and e.data is not null and app.on_day(e.data,(now() at time zone x.tz)::date)$$;

alter table app.logins add column daily smallint check(daily between 0 and 23);
create function public.my_daily(h int default null) returns int language plpgsql security definer set search_path='' as $$
begin
  if h is not null then update app.logins set daily=case when h between 0 and 23 then h end where user_id=auth.uid(); end if;
  return (select daily from app.logins where user_id=auth.uid());
end$$;

create table app.widgets(key text primary key, user_id uuid not null references auth.users on delete cascade, at timestamptz not null default now());
-- the key itself is never kept, only its fingerprint; a login has at most five, the oldest goes first
create function public.make_widget() returns text language plpgsql security definer set search_path='' as $$
declare k text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
begin
  if app.my_family() is null then raise exception 'no'; end if;
  insert into app.widgets values(encode(sha256(convert_to(k,'UTF8')),'hex'),auth.uid());
  delete from app.widgets where user_id=auth.uid() and key not in(select key from app.widgets where user_id=auth.uid() order by at desc limit 5);
  return k;
end$$;
create function public.srv_widget(k text) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('today',t.d,'days',(select jsonb_agg(jsonb_build_object('d',t.d+i,'list',app.day_list(l.family,t.d+i)) order by i) from generate_series(0,7) i))
  from app.widgets w join app.logins l on l.user_id=w.user_id join app.families f on f.id=l.family cross join lateral(select (now() at time zone f.tz)::date d) t
  where w.key=encode(sha256(convert_to(k,'UTF8')),'hex')$$;

create or replace function app.tick() returns void language plpgsql security definer set search_path='' as $$
begin
  insert into app.outbox(user_id,kind,ref,due,data)
  select l.user_id,'rem',concat_ws(':','rem',e.id,x.d,e.data->>'start',e.data->>'rem'),x.due,jsonb_build_object('title',e.data->>'title','start',e.data->>'start','rem',(e.data->>'rem')::int,'snd',e.data->>'snd')
  from app.families f join public.docs e on e.family=f.id and e.col='events' and e.data is not null
  cross join lateral(select g.d,app.due(e.data,g.d,f.tz) due from (values((now() at time zone f.tz)::date),((now() at time zone f.tz)::date+1)) g(d)) x
  -- who is reminded: the people of the entry; if one of them has no login, or it is for nobody in particular, the whole family
  cross join lateral(select array(select jsonb_array_elements_text(case when jsonb_typeof(e.data->'who')='array' then e.data->'who' else '[]' end)) w) w
  cross join lateral(select array(select w from unnest(w.w) w join public.docs m on m.family=f.id and m.col='members' and m.id=w and m.data is not null) w) p
  join app.logins l on l.family=f.id
  where jsonb_typeof(e.data->'rem')='number' and coalesce(e.data->>'all','false')<>'true'
    and x.due<=now() and x.due>now()-interval '3 minutes' and app.starts(e.data,x.d)
    and (cardinality(p.w)=0 or app.doc(f.id,'people',l.user_id::text)->>'member'=any(p.w)
      or exists(select 1 from unnest(p.w) m where not exists(select 1 from public.docs q where q.family=f.id and q.col='people' and q.data->>'member'=m)))
  on conflict do nothing;
  -- morning overview
  insert into app.outbox(user_id,kind,ref,due,data)
  select l.user_id,'day','day:'||x.d,x.due,jsonb_build_object('list',app.day_list(f.id,x.d))
  from app.logins l join app.families f on f.id=l.family
  cross join lateral(select (now() at time zone f.tz)::date d,((now() at time zone f.tz)::date+make_time(l.daily,0,0)) at time zone f.tz due) x
  where l.daily is not null and x.due<=now() and x.due>now()-interval '3 minutes'
  on conflict do nothing;
  if exists(select 1 from app.outbox where sent is null and due<=now()) then perform app.kick(); end if;
  delete from app.outbox where due<now()-interval '14 days';
  delete from app.codes where expires<now()-interval '14 days';
end$$;
create or replace function public.srv_push(secret text) returns jsonb language plpgsql security definer set search_path='' as $$
declare o jsonb;
begin
  if secret is distinct from (select value from app.config where key='secret') then raise exception 'no'; end if;
  with t as(update app.outbox set sent=now() where id in(select id from app.outbox where sent is null and due<=now() order by due limit 200 for update skip locked) returning *)
  select jsonb_agg(jsonb_build_object('kind',t.kind,'ref',t.ref,'data',t.data,'n',app.today_count(l.family),'endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth,'lang',s.lang)) into o
  from t join app.subs s on s.user_id=t.user_id join app.logins l on l.user_id=t.user_id where t.due>now()-interval '6 hours' and not(s.shared and t.kind='msg');
  return coalesce(o,'[]');
end$$;

revoke execute on all functions in schema app from public,anon,authenticated;
grant execute on function app.my_family(),app.may_read(uuid,text),app.may_write(uuid,text,text) to authenticated;
revoke execute on function public.my_daily(int),public.make_widget(),public.srv_widget(text) from public,anon,authenticated;
grant execute on function public.my_daily(int),public.make_widget() to authenticated;
grant execute on function public.srv_widget(text) to service_role;
