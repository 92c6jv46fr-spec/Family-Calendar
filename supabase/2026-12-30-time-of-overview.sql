-- morning overview at any minute instead of full hours only
alter table app.logins add column morning time;
update app.logins set morning=make_time(daily,0,0) where daily is not null;
-- null asks, an empty text turns it off, 'HH:MM' sets it
create function public.my_morning(t text default null) returns text language plpgsql security definer set search_path='' as $$
begin
  if t='' then update app.logins set morning=null where user_id=auth.uid();
  elsif t ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then update app.logins set morning=t::time where user_id=auth.uid(); end if;
  return (select to_char(morning,'HH24:MI') from app.logins where user_id=auth.uid());
end$$;
-- pages still open in the version before keep working
create or replace function public.my_daily(h int default null) returns int language plpgsql security definer set search_path='' as $$
begin
  if h is not null then update app.logins set morning=case when h between 0 and 23 then make_time(h,0,0) end where user_id=auth.uid(); end if;
  return (select extract(hour from morning)::int from app.logins where user_id=auth.uid());
end$$;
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
  select l.user_id,'day',concat_ws(':','day',x.d,to_char(l.morning,'HH24MI')),x.due,jsonb_build_object('list',app.day_list(f.id,x.d))
  from app.logins l join app.families f on f.id=l.family
  cross join lateral(select (now() at time zone f.tz)::date d,((now() at time zone f.tz)::date+l.morning) at time zone f.tz due) x
  where l.morning is not null and x.due<=now() and x.due>now()-interval '3 minutes'
  on conflict do nothing;
  if exists(select 1 from app.outbox where sent is null and due<=now()) then perform app.kick(); end if;
  delete from app.outbox where due<now()-interval '14 days';
  delete from app.codes where expires<now()-interval '14 days';
end$$;
revoke execute on function public.my_morning(text) from public,anon,authenticated;
grant execute on function public.my_morning(text) to authenticated;
