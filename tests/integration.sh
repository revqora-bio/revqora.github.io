#!/usr/bin/env bash
# Only disposable, loopback-bound test containers. Never connect to a hosted project.
set -euo pipefail
for name in rbpg rbauth rbrest; do
 if docker container inspect "$name" >/dev/null 2>&1; then echo "$name already exists"; exit 1; fi
done
docker network create rbtest >/dev/null
cleanup(){
 if [[ -n ${proxy:-} ]]; then kill "$proxy" || true; fi
 if [[ -n ${site:-} ]]; then kill "$site" || true; fi
 docker rm -fv rbrest rbauth rbpg >/dev/null 2>&1 || true
 docker network rm rbtest >/dev/null
}
trap cleanup EXIT
export POSTGRES_PASSWORD=$(openssl rand -hex 24)
export GOTRUE_JWT_SECRET=$(openssl rand -hex 32)
export PGRST_JWT_SECRET="$GOTRUE_JWT_SECRET"
export PGRST_DB_URI="postgres://postgres:$POSTGRES_PASSWORD@rbpg:5432/postgres?sslmode=disable"
export GOTRUE_DB_DATABASE_URL="$PGRST_DB_URI&search_path=auth"
docker run -d --name rbpg --network rbtest -e POSTGRES_PASSWORD postgres:17-alpine
for i in {1..60}; do docker exec rbpg pg_isready -h localhost -U postgres && break; sleep 1; done
sql(){ docker exec -i rbpg psql -U postgres -v ON_ERROR_STOP=1; }
sed '/^create table auth\./d' tests/postgres.sql | sql
docker run -d --name rbauth --network rbtest -p 127.0.0.1:5581:9999 -e GOTRUE_DB_DATABASE_URL -e GOTRUE_JWT_SECRET -e GOTRUE_MFA_TOTP_ENROLL_ENABLED=true -e GOTRUE_MFA_TOTP_VERIFY_ENABLED=true -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://127.0.0.1:5580/auth/v1 -e GOTRUE_SITE_URL=http://127.0.0.1:8241 -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_MAILER_AUTOCONFIRM=true -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true ghcr.io/supabase/gotrue:v2.200.0
curl --retry 20 --retry-all-errors --retry-delay 1 -fsS http://127.0.0.1:5581/health
for f in supabase/migrations/*.sql; do sql <"$f"; done
# Both registries publish the same pinned Supabase PostgREST release.
rest_image=public.ecr.aws/supabase/postgrest:v16.8
if ! docker image inspect "$rest_image" >/dev/null 2>&1 && ! docker pull "$rest_image"; then
 rest_image=ghcr.io/supabase/postgrest:v16.8
fi
docker run -d --name rbrest --network rbtest -p 127.0.0.1:5582:3000 -e PGRST_DB_URI -e PGRST_JWT_SECRET -e PGRST_DB_ANON_ROLE=anon "$rest_image"
python tests/loopback.py & proxy=$!
python -m http.server 8241 --bind 127.0.0.1 >/dev/null 2>&1 & site=$!
sleep 3
kill -0 "$proxy" "$site"
python scripts/platform_api.py
python scripts/portal_browser.py
