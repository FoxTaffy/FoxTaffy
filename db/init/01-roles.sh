#!/bin/bash
# Роли PostgREST. Выполняется один раз, при инициализации пустого тома PostgreSQL.
#   anon          — публичные запросы с сайта, только чтение
#   app_admin     — админка (JWT выдаёт upload-api), чтение и запись
#   authenticator — под ним подключается PostgREST и переключается на одну из ролей выше
set -euo pipefail

psql -v ON_ERROR_STOP=1 -v pass="$PGRST_DB_PASS" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
CREATE ROLE anon NOLOGIN;
CREATE ROLE app_admin NOLOGIN;
CREATE ROLE authenticator NOINHERIT LOGIN PASSWORD :'pass';
GRANT anon, app_admin TO authenticator;
SQL
