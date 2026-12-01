#!/usr/bin/env bash
# ================================================
# FOXTAFFY.GAY — Deploy Script
# Запуск: bash /var/www/foxtaffy.gay/deploy.sh
# ================================================
set -euo pipefail

SITE_DIR="/var/www/foxtaffy.gay"
CERTBOT_WEBROOT="/var/www/certbot"
cd "$SITE_DIR"

# Защита .env — только root может читать (исправляем до любых операций)
chmod 600 "$SITE_DIR/.env" 2>/dev/null || true

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🦊 FoxTaffy Deploy"
echo "   $(date '+%Y-%m-%d %H:%M:%S')"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── 1. Docker контейнеры ─────────────────────────
echo ""
echo "🐳 Запуск Docker контейнеров..."
# Обновляем только внешние образы, не собираемые локально
docker compose pull --quiet db postgrest 2>/dev/null || true
mkdir -p "$SITE_DIR/storage" "$SITE_DIR/dist"

# Проверки до любых изменений на сервере
npm ci --prefer-offline
npm run lint
npm test

# upload-api работает не от root (uid 1000): загрузки должны принадлежать ему
chown -R 1000:1000 "$SITE_DIR/storage"

docker compose up -d --build --remove-orphans

# Миграции повторяемы, прогоняем все при каждой выкладке
until docker compose exec -T db sh -c 'pg_isready -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"'; do sleep 2; done
for migration in db/migrations/*.sql; do
    docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$migration"
done
echo "✅ Контейнеры запущены"

# ── 2. Фронтенд ──────────────────────────────────
echo ""
echo "🔨 Сборка фронтенда..."
npm run build
echo "✅ Сборка готова: dist/"

# ── 3. Nginx ─────────────────────────────────────
echo ""
NGINX_CONF="/etc/nginx/sites-available/foxtaffy"
SSL_CERT="/etc/letsencrypt/live/foxtaffy.gay/fullchain.pem"

# Всегда обновляем конфиг из репозитория
echo "🔧 Обновляю nginx конфиг из репозитория..."
cp "$SITE_DIR/nginx/foxtaffy.conf" "$NGINX_CONF"

# Создаём симлинк если его нет
if [[ ! -L "/etc/nginx/sites-enabled/foxtaffy" ]]; then
    echo "🔗 Создаю симлинк nginx..."
    ln -sf "$NGINX_CONF" /etc/nginx/sites-enabled/foxtaffy
fi

# Первичная установка: получаем SSL сертификат если его нет
if [[ ! -f "$SSL_CERT" ]]; then
    echo "🔒 Первичная установка: получаем SSL сертификат..."

    # Создаём директорию для certbot webroot (нужна для ACME-challenge)
    mkdir -p "$CERTBOT_WEBROOT"

    # Временный HTTP-only конфиг для Certbot
    cat > /etc/nginx/sites-available/foxtaffy-tmp << TMPEOF
server {
    listen 80;
    server_name foxtaffy.gay www.foxtaffy.gay;
    root $SITE_DIR/dist;
    location /.well-known/acme-challenge/ {
        root $CERTBOT_WEBROOT;
        try_files \$uri =404;
    }
    location / { try_files \$uri /index.html; }
}
TMPEOF
    ln -sf /etc/nginx/sites-available/foxtaffy-tmp /etc/nginx/sites-enabled/foxtaffy-tmp
    rm -f /etc/nginx/sites-enabled/foxtaffy
    nginx -t && systemctl reload nginx

    certbot certonly --webroot --webroot-path="$CERTBOT_WEBROOT" \
        -d foxtaffy.gay -d www.foxtaffy.gay \
        --non-interactive --agree-tos -m webmaster@foxtaffy.gay || \
    certbot --nginx \
        -d foxtaffy.gay -d www.foxtaffy.gay \
        --non-interactive --agree-tos -m webmaster@foxtaffy.gay || \
        echo "⚠️  Certbot: запусти вручную — certbot --nginx -d foxtaffy.gay -d www.foxtaffy.gay"

    rm -f /etc/nginx/sites-enabled/foxtaffy-tmp
    ln -sf "$NGINX_CONF" /etc/nginx/sites-enabled/foxtaffy
fi

nginx -t && systemctl reload nginx
echo "✅ Nginx перезагружен"

# ── 4. Статус ─────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Deploy завершён!"
echo ""
docker compose ps
echo ""
echo "🌐 https://foxtaffy.gay"
echo "🗄️  PostgREST:  http://localhost:3001"
echo "📤 Upload API: http://localhost:3002"
echo ""
echo "Логи: docker compose -f $SITE_DIR/docker-compose.yml logs -f"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
