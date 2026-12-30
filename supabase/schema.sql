-- Family calendar: tables, access rules, reminders. Run once on an empty Supabase project.
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ---- private part: nothing in here can be reached from the app directly ----
create schema app;
revoke all on schema app from public;
create table app.families(id uuid primary key default gen_random_uuid(), name text not null, tz text not null default 'Europe/Vienna', at timestamptz not null default now());
create table app.logins(user_id uuid primary key references auth.users on delete cascade, family uuid not null references app.families on delete cascade, owner boolean not null default false);
create table app.codes(code text primary key, family uuid not null references app.families on delete cascade, kind text not null check(kind in('invite','reset')), user_id uuid references auth.users on delete cascade, owner boolean not null default false, expires timestamptz not null, used timestamptz);
create table app.subs(endpoint text primary key, user_id uuid not null references auth.users on delete cascade, p256dh text not null, auth text not null, lang text not null default 'de', shared boolean not null default false, at timestamptz not null default now());
create table app.outbox(id bigint generated always as identity primary key, user_id uuid not null references auth.users on delete cascade, kind text not null, ref text not null, due timestamptz not null, data jsonb not null default '{}', sent timestamptz, unique(user_id,ref));
create index on app.outbox(due) where sent is null;
create table app.config(key text primary key, value text not null);
insert into app.config values('secret',replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''));

create function app.my_family() returns uuid language sql stable security definer set search_path='' as
$$select family from app.logins where user_id=auth.uid()$$;

-- ---- the calendar's documents: col is the folder, id the name, data the content (null = deleted) ----
create table public.docs(family uuid not null default app.my_family() references app.families on delete cascade, col text not null check(length(col)<200), id text not null check(length(id)<200), data jsonb, rev bigint not null default 0, at timestamptz not null default now(), primary key(family,col,id));
create index on public.docs(family,col,rev);
-- one line per folder with its latest change; devices listen to this and then fetch what is new
create table public.pulse(family uuid not null references app.families on delete cascade, col text not null, rev bigint not null default 0, primary key(family,col));

create function app.may_read(f uuid,c text) returns boolean language sql stable security definer set search_path='' as
$$select f=app.my_family() and (c not like 'data/%' or c='data/users/'||auth.uid())$$;
create function app.may_write(f uuid,c text,i text) returns boolean language sql stable security definer set search_path='' as
$$select f=app.my_family() and case
  when c in('events','members','notes','voice') then true
  when c='people' then i=auth.uid()::text
  else c in('mail/'||auth.uid()||'/box','mail/'||auth.uid()||'/voice','data/users/'||auth.uid()) end$$;
alter table public.docs enable row level security;
alter table public.pulse enable row level security;
revoke all on public.docs,public.pulse from anon,authenticated,public;
grant select,insert,update on public.docs to authenticated;
grant select on public.pulse to authenticated;
grant usage on schema app to authenticated;
create policy read on public.docs for select to authenticated using(app.may_read(family,col));
create policy ins on public.docs for insert to authenticated with check(app.may_write(family,col,id));
create policy upd on public.docs for update to authenticated using(app.may_write(family,col,id)) with check(app.may_write(family,col,id));
create policy read on public.pulse for select to authenticated using(app.may_read(family,col));
alter publication supabase_realtime add table public.pulse;

-- ---- notifications ----
create function app.kick() returns void language plpgsql security definer set search_path='' as $$
declare u text:=(select value from app.config where key='url');
begin
  if u is null then return; end if;
  perform net.http_post(url:=u,body:='{"do":"push"}'::jsonb,headers:=jsonb_build_object('Content-Type','application/json','x-secret',(select value from app.config where key='secret')));
exception when others then raise warning 'kick: %',sqlerrm;
end$$;
create function app.doc(f uuid,c text,i text) returns jsonb language sql stable security definer set search_path='' as
$$select data from public.docs where family=f and col=c and id=i$$;

create function app.on_doc() returns trigger language plpgsql security definer set search_path='' as $$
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
  end if;
  if n>0 then perform app.kick(); end if;
  return new;
end$$;
create trigger on_doc before insert or update on public.docs for each row execute function app.on_doc();

-- does entry e take place on day d? the same rules as in the calendar itself; a series counts from its first day
create function app.starts(e jsonb,d date) returns boolean language plpgsql immutable set search_path='' as $$
declare a date;
begin
  a:=(e->>'date')::date;
  if d<a or coalesce(e->'skip','[]'::jsonb) ? d::text then return false; end if;
  return case e->>'repeat' when 'daily' then true
    when 'weekly' then extract(dow from a)=extract(dow from d)
    when 'monthly' then extract(day from a)=extract(day from d)
    when 'yearly' then to_char(a,'MMDD')=to_char(d,'MMDD')
    else a=d end;
exception when others then return false;
end$$;
create function app.due(e jsonb,d date,tz text) returns timestamptz language plpgsql stable set search_path='' as $$
begin return (d+(e->>'start')::time) at time zone tz-make_interval(mins=>(e->>'rem')::int);
exception when others then return null;
end$$;
-- runs every minute
create function app.tick() returns void language plpgsql security definer set search_path='' as $$
begin
  insert into app.outbox(user_id,kind,ref,due,data)
  select l.user_id,'rem',concat_ws(':','rem',e.id,x.d,e.data->>'start',e.data->>'rem'),x.due,jsonb_build_object('title',e.data->>'title','start',e.data->>'start','rem',(e.data->>'rem')::int)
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
  if exists(select 1 from app.outbox where sent is null and due<=now()) then perform app.kick(); end if;
  delete from app.outbox where due<now()-interval '14 days';
  delete from app.codes where expires<now()-interval '14 days';
end$$;
select cron.schedule('family-tick','* * * * *','select app.tick()');
-- the log of these runs would otherwise grow without end
select cron.schedule('family-tidy','17 3 * * *',$$delete from cron.job_run_details where end_time<now()-interval '2 days'$$);

-- ---- what the app may call ----
create function public.save_push(endpoint text,p256dh text,auth text,lang text,shared boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  if app.my_family() is null or save_push.endpoint !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' or length(endpoint)>2000 then raise exception 'no'; end if;
  insert into app.subs as s values(save_push.endpoint,auth.uid(),save_push.p256dh,save_push.auth,left(save_push.lang,2),save_push.shared)
  on conflict on constraint subs_pkey do update set user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,lang=excluded.lang,shared=excluded.shared,at=now();
end$$;
create function public.drop_push(endpoint text) returns void language sql security definer set search_path='' as
$$delete from app.subs s where s.endpoint=drop_push.endpoint and s.user_id=auth.uid()$$;
create function public.family_info() returns jsonb language sql stable security definer set search_path='' as
$$select jsonb_build_object('family',l.family,'owner',l.owner,'logins',case when l.owner then(select jsonb_agg(jsonb_build_object('id',x.user_id,'email',u.email) order by u.created_at) from app.logins x join auth.users u on u.id=x.user_id where x.family=l.family) end) from app.logins l where l.user_id=auth.uid()$$;
create function app.new_code(f uuid,k text,u uuid,o boolean) returns text language sql security definer set search_path='' as
$$insert into app.codes(code,family,kind,user_id,owner,expires) values(upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),f,k,u,o,now()+case k when 'invite' then interval '7 days' else interval '1 day' end) returning code$$;
create function public.make_code(who uuid default null) returns text language plpgsql security definer set search_path='' as $$
declare f uuid:=(select family from app.logins where user_id=auth.uid() and owner);
begin
  if f is null or (who is not null and not exists(select 1 from app.logins where user_id=who and family=f)) then raise exception 'no'; end if;
  return app.new_code(f,case when who is null then 'invite' else 'reset' end,who,false);
end$$;

-- ---- only for the server function ----
create function public.srv_code(c text) returns jsonb language sql stable security definer set search_path='' as
$$select jsonb_build_object('kind',kind,'user_id',user_id) from app.codes where code=c and used is null and expires>now()$$;
create function public.srv_take(c text,u uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare r app.codes;
begin
  update app.codes set used=now() where code=c and used is null and expires>now() and (kind='invite' or user_id=u) returning * into r;
  if r.code is null then return false; end if;
  if r.kind='invite' then insert into app.logins values(u,r.family,r.owner); end if;
  return true;
end$$;
create function public.srv_vapid(v text default null) returns text language plpgsql security definer set search_path='' as $$
begin
  if v is not null then insert into app.config values('vapid',v) on conflict do nothing; end if;
  return (select value from app.config where key='vapid');
end$$;
create function public.srv_push(secret text) returns jsonb language plpgsql security definer set search_path='' as $$
declare o jsonb;
begin
  if secret is distinct from (select value from app.config where key='secret') then raise exception 'no'; end if;
  with t as(update app.outbox set sent=now() where id in(select id from app.outbox where sent is null and due<=now() order by due limit 200 for update skip locked) returning *)
  select jsonb_agg(jsonb_build_object('kind',t.kind,'ref',t.ref,'data',t.data,'endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth,'lang',s.lang)) into o
  from t join app.subs s on s.user_id=t.user_id where t.due>now()-interval '6 hours' and not(s.shared and t.kind='msg');
  return coalesce(o,'[]');
end$$;
create function public.srv_gone(endpoint text) returns void language sql security definer set search_path='' as
$$delete from app.subs s where s.endpoint=srv_gone.endpoint$$;

revoke execute on all functions in schema app,public from public,anon,authenticated;
grant execute on function app.my_family(),app.may_read(uuid,text),app.may_write(uuid,text,text) to authenticated;
grant execute on function public.save_push(text,text,text,text,boolean),public.drop_push(text),public.family_info(),public.make_code(uuid) to authenticated;
grant execute on function public.srv_code(text),public.srv_take(text,uuid),public.srv_vapid(text),public.srv_push(text),public.srv_gone(text) to service_role;
