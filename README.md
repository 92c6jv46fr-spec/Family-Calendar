# Familienkalender

Web app for the home screen: calendar page (`src/calendar.html`), login, data and notifications around it (`src/shell.js`), Supabase behind it (`supabase/`).

- Build: `npm install && node build.mjs` writes `docs/`, which GitHub Pages serves.
- New calendar design: copy the page over `src/calendar.html` and build. The build stops if a place it adapts has changed.
- Database: run `supabase/schema.sql` once; deploy `supabase/functions/family` with `verify_jwt` off; then
  `insert into app.config values('url','https://<project>.supabase.co/functions/v1/family');`,
  `insert into app.families(name) values('…');` and `select app.new_code('<family id>','invite',null,true);` for the owner's code.
- `docs/config.js` holds the project address and its publishable key. Both are meant to be public; access is decided by the rules in the database.
- Public holidays: `python tools/public-holidays.py` (needs `pip install holidays`) writes `src/holidays.js` for 2026 to 2036. Run it once a year, because laws change. Not included: holidays of single towns, and regional ones in Spain, France, Italy, Portugal, the USA and New Zealand.
- Test: `test/stack.sh` starts a local Supabase in Docker, `node test/e2e.mjs` runs two people through it.
- Series that leave out public holidays: the dates are written into the entry's `skip` when it is saved (and again when the family changes its country), so the database needs no holiday data. After a yearly update of `src/holidays.js`, series saved earlier keep their old dates until they are saved again.
