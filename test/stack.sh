#!/bin/bash
# A real Supabase (database, login, live updates, server function) on this machine, for testing only.
cd "$(dirname "$0")/.."; M=mirror.gcr.io
export JWT=test-secret-with-at-least-32-characters-0000
docker rm -f fk-db fk-auth fk-rest fk-rt >/dev/null 2>&1; pkill -f test/gate[.]mjs; pkill -f "deno[ ]run.*family/index"
docker run -d --name fk-db --network host -e POSTGRES_PASSWORD=pw -e JWT_SECRET=$JWT -e JWT_EXP=3600 $M/supabase/postgres:17.6.1.136 postgres -c config_file=/etc/postgresql/postgresql.conf -c log_min_messages=error >/dev/null
q(){ docker exec -i -e PGPASSWORD=pw fk-db psql -h localhost -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -qAt "$@"; }
for i in $(seq 40); do sleep 1; docker logs fk-db 2>&1 | grep -q "init process complete" && q -c 'select 1' >/dev/null 2>&1 && break; done
q -c "alter role supabase_auth_admin password 'pw';alter role authenticator password 'pw';create schema if not exists _realtime;alter schema _realtime owner to supabase_admin;"
docker run -d --name fk-auth --network host -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://localhost:8000 -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:pw@localhost:5432/postgres -e GOTRUE_SITE_URL=http://localhost -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_EXP=3600 -e GOTRUE_JWT_SECRET=$JWT -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true $M/supabase/gotrue:v2.200.0 >/dev/null
docker run -d --name fk-rt --network host -e PORT=4000 -e DB_HOST=localhost -e DB_PORT=5432 -e DB_USER=supabase_admin -e DB_PASSWORD=pw -e DB_NAME=postgres -e "DB_AFTER_CONNECT_QUERY=SET search_path TO _realtime" -e DB_ENC_KEY=supabaserealtime -e API_JWT_SECRET=$JWT -e METRICS_JWT_SECRET=$JWT -e SECRET_KEY_BASE=UpNVntn3cDxHJpq99YMc1T1AQgQpc8kfYTuRgBiYa15BLrx8etQoXz3gZv1/u2oq -e "ERL_AFLAGS=-proto_dist inet_tcp" -e GEN_RPC_SOCKET_IP=127.0.0.1 -e RLIMIT_NOFILE=10000 -e APP_NAME=realtime -e SEED_SELF_HOST=true -e RUN_JANITOR=true $M/supabase/realtime:v2.190.20 >/dev/null
for i in $(seq 30); do curl -s localhost:9999/health >/dev/null && break; sleep 1; done
docker exec -i -e PGPASSWORD=pw fk-db psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -q < <(cat supabase/schema.sql supabase/2026-*.sql) || exit 1
q -c "insert into app.config values('url','http://localhost:8000/functions/v1/family');"
docker run -d --name fk-rest --network host -e PGRST_DB_URI=postgres://authenticator:pw@localhost:5432/postgres -e PGRST_DB_SCHEMAS=public -e PGRST_DB_MAX_ROWS=1000 -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET=$JWT -e PGRST_SERVER_PORT=3000 $M/postgrest/postgrest:v14.18 >/dev/null
nohup node test/gate.mjs > /tmp/gate.log 2>&1 &
PORT=8001 SUPABASE_URL=http://localhost:8000 SUPABASE_SERVICE_ROLE_KEY=$(node test/gate.mjs key service_role) nohup node_modules/.bin/deno run --no-check -A supabase/functions/family/index.ts > /tmp/fn.log 2>&1 &
sleep 4; curl -s localhost:8000/functions/v1/family -d '{"do":"key"}'; echo; docker logs fk-rt 2>&1 | tail -2
