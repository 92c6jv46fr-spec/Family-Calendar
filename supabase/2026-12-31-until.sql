-- a series may have a last day: until = 'YYYY-MM-DD'
create or replace function app.starts(e jsonb,d date) returns boolean language plpgsql immutable set search_path='' as $$
declare a date;
begin
  a:=(e->>'date')::date;
  if d<a or coalesce(e->'skip','[]'::jsonb) ? d::text then return false; end if;
  if coalesce(e->>'repeat','none')<>'none' and d>nullif(e->>'until','')::date then return false; end if;
  return case e->>'repeat' when 'daily' then true
    when 'weekly' then case when jsonb_typeof(e->'days')='array' and jsonb_array_length(e->'days')>0 then e->'days' @> to_jsonb(extract(dow from d)::int) else extract(dow from a)=extract(dow from d) end
    when 'monthly' then extract(day from a)=extract(day from d)
    when 'yearly' then to_char(a,'MMDD')=to_char(d,'MMDD')
    else a=d end;
exception when others then return false;
end$$;
