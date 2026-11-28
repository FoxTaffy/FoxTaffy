#!/usr/bin/env bash
# Бэкап базы и загруженных файлов. Хранит 14 последних копий.
#   Cron: 0 4 * * * /var/www/foxtaffy.gay/scripts/backup.sh
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p backups storage
stamp=$(date +%Y%m%d-%H%M%S)

docker compose exec -T db sh -c 'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "backups/db-$stamp.dump.tmp"
mv "backups/db-$stamp.dump.tmp" "backups/db-$stamp.dump"
tar -czf "backups/storage-$stamp.tar.gz" storage

for prefix in db storage; do
  ls -1t backups/$prefix-[0-9]* | tail -n +15 | xargs -r rm --
done
echo "Готово: backups/*-$stamp*"
