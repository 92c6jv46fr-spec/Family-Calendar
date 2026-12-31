-- what holds for the whole family, such as the country of its public holidays, lies in the folder "home"
create or replace function app.may_write(f uuid,c text,i text) returns boolean language sql stable security definer set search_path='' as
$$select f=app.my_family() and case
  when c in('events','members','notes','voice','todos','home') then true
  when c='people' then i=auth.uid()::text
  else c in('mail/'||auth.uid()||'/box','mail/'||auth.uid()||'/voice','data/users/'||auth.uid()) end$$;
