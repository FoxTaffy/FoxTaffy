#!/usr/bin/env python3
"""Переносит данные из бэкапа старой базы (pg_dumpall, .gz) и архива файлов в новую схему.

    restore-backup.py DUMP.gz STORAGE.zip --storage ./storage --sql out.sql

Печатает в stdout отчёт, пишет SQL-импорт в --sql и раскладывает картинки в --storage.
SQL выполняется отдельно и только в пустую базу со схемой db/init/02-schema.sql:

    docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < out.sql
"""
import argparse, gzip, os, re, shutil, sys, urllib.parse, zipfile

TABLES = ['persons', 'fursonas', 'tags', 'arts', 'art_collaborators', 'art_fursonas', 'art_tags',
          'cons', 'con_links', 'con_features', 'con_photos', 'con_purchases']
BUCKETS = {'Convent': 'convent', 'gallery': 'gallery', 'Main': 'main'}
IMAGE_EXT = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif'}
OLD_URL = re.compile(r'https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/(Convent|gallery|Main)/')
MEDIA_REF = re.compile(r'/media/[^"\t\n\\]+?\.(?:jpe?g|png|gif|webp|avif)', re.I)


def read_dump(path):
    """Определения таблиц и COPY-блоки схемы public."""
    creates, copies = {}, {}
    with gzip.open(path, 'rt', encoding='utf-8') as dump:
        for line in dump:
            if m := re.match(r'CREATE TABLE public\.(\w+) \(', line):
                body = []
                for row in dump:
                    if row.startswith(');'):
                        break
                    row = row.rstrip().rstrip(',')
                    if not row.lstrip().startswith('CONSTRAINT'):
                        # только имя и тип: ограничения проверит новая схема
                        body.append(re.split(r' DEFAULT | NOT NULL', row)[0])
                creates[m[1]] = body
            elif m := re.match(r'COPY public\.(\w+) \((.*)\) FROM stdin;', line):
                rows = []
                for row in dump:
                    if row == '\\.\n':
                        break
                    rows.append(OLD_URL.sub(lambda b: f'/media/{BUCKETS[b[1]]}/', row))
                copies[m[1]] = (m[2], rows)
    missing = [t for t in TABLES if t not in copies]
    if missing:
        sys.exit(f'В дампе нет таблиц: {", ".join(missing)}')
    return creates, copies


TRANSFORM = r"""
INSERT INTO persons  SELECT id, nickname, avatar_url, is_friend, created_at FROM legacy.persons;
INSERT INTO fursonas SELECT id, person_id, name, avatar_url, created_at FROM legacy.fursonas;
INSERT INTO tags     SELECT id, name, created_at FROM legacy.tags;
INSERT INTO arts     SELECT id, title, image_url, thumbnail_url, is_nsfw, upload_date
                       FROM legacy.arts WHERE NOT is_deleted;
INSERT INTO art_collaborators SELECT c.art_id, c.person_id, c.role FROM legacy.art_collaborators c
                       JOIN arts a ON a.id = c.art_id;
INSERT INTO art_fursonas SELECT f.art_id, f.fursona_id, COALESCE(f.display_order, 1) FROM legacy.art_fursonas f
                       JOIN arts a ON a.id = f.art_id;
INSERT INTO art_tags SELECT t.art_id, t.tag_id FROM legacy.art_tags t JOIN arts a ON a.id = t.art_id;

-- attendance_status был строкой 'attended' или JSON {"status":..,"roles":[..]}
CREATE FUNCTION legacy.attendance(raw text) RETURNS text[] LANGUAGE sql AS $$
  SELECT CASE WHEN raw LIKE '{%'
    THEN ARRAY[raw::jsonb->>'status'] || ARRAY(SELECT jsonb_array_elements_text(COALESCE(raw::jsonb->'roles', '[]')))
    ELSE ARRAY[COALESCE(NULLIF(raw, ''), 'planning')] END
$$;
CREATE FUNCTION legacy.list(j jsonb) RETURNS text[] LANGUAGE sql AS $$
  SELECT ARRAY(SELECT jsonb_array_elements_text(COALESCE(j, '[]')))
$$;

INSERT INTO cons (
  id, created_at, updated_at, name, slug, subtitle, description, event_type,
  event_date, event_end_date, announced_date, location, city, country, official_website,
  attendance_status, avatar_url, meta_image, meta_title, meta_description, photos_folder,
  expected_visitors, attendees_count, has_dealers_den, has_art_show, has_fursuit_parade, has_competitions,
  entrance_fee, total_spent, purchases_summary, review_completed, my_review, conclusion, pros, cons_text,
  my_rating, rating_organization, rating_program, rating_atmosphere, rating_location,
  rating_participants, rating_food)
SELECT
  c.id, c.created_at, c.updated_at, c.name,
  c.slug, c.subtitle, c.description, c.event_type,
  (c.event_date AT TIME ZONE 'UTC')::date, c.event_end_date, (c.announced_date AT TIME ZONE 'UTC')::date,
  c.location, c.city, c.country, NULLIF(c.official_website, ''),
  legacy.attendance(c.attendance_status), c.avatar_url, c.meta_image, c.meta_title, c.meta_description,
  -- имя папки: из пути уже загруженных фото, иначе последний сегмент старого значения
  COALESCE(
    (SELECT split_part(p.file_path, '/', 2) FROM legacy.con_photos p
      WHERE p.con_id = c.id AND p.file_path LIKE 'events/%' LIMIT 1),
    NULLIF(regexp_replace(rtrim(c.photos_folder, '/'), '^.*/', ''), '')),
  c.expected_visitors, c.attendees_count,
  COALESCE(c.has_dealers_den, false), COALESCE(c.has_art_show, false),
  COALESCE(c.has_fursuit_parade, false), COALESCE(c.has_competitions, false),
  COALESCE(c.entrance_fee, 0), COALESCE(c.total_spent, 0), c.purchases_summary,
  COALESCE(c.review_completed, false), c.my_review, c.conclusion,
  legacy.list(c.pros), legacy.list(c.cons_text),
  c.my_rating, c.rating_organization, c.rating_program, c.rating_atmosphere, c.rating_location,
  c.rating_participants, c.rating_food
FROM legacy.cons c;

INSERT INTO con_links SELECT id, con_id, link_type, title, url, icon_class,
  COALESCE(display_order, 0), COALESCE(is_active, true) FROM legacy.con_links;
INSERT INTO con_features SELECT id, con_id, feature_type, title, description, icon_class,
  COALESCE(is_featured, false), COALESCE(display_order, 0) FROM legacy.con_features;

-- Отбрасываем то, что сайт и так скрывал: записи-миниатюры и повторы одного файла в мероприятии
INSERT INTO con_photos (id, con_id, image_url, thumbnail_url, caption, is_featured, display_order,
                        file_path, thumbnail_path, file_size, file_name)
SELECT DISTINCT ON (con_id, regexp_replace(image_url, '^.*/', ''))
  id, con_id, image_url, thumbnail_url, caption, COALESCE(is_featured, false), COALESCE(display_order, 0),
  file_path, thumbnail_path, file_size, file_name
FROM legacy.con_photos
WHERE image_url IS NOT NULL AND image_url !~ '(thumb_|/thumbnails/)'
ORDER BY con_id, regexp_replace(image_url, '^.*/', ''), display_order, id;

-- Триггер пересчёта на время импорта выключен: суммы переносим как были
ALTER TABLE con_purchases DISABLE TRIGGER con_purchases_total;
INSERT INTO con_purchases SELECT id, con_id, COALESCE(item_name, title),
  COALESCE(NULLIF(price, '')::numeric, 0), image_url, COALESCE(purchased_at, now()) FROM legacy.con_purchases;
ALTER TABLE con_purchases ENABLE TRIGGER con_purchases_total;
"""


def build_sql(creates, copies):
    out = ['BEGIN;', 'CREATE SCHEMA legacy;']
    for table in TABLES:
        out.append(f'CREATE TABLE legacy.{table} (\n' + ',\n'.join(creates[table]) + '\n);')
        columns, rows = copies[table]
        out.append(f'COPY legacy.{table} ({columns}) FROM stdin;\n' + ''.join(rows) + '\\.')
    out += [TRANSFORM, 'DROP SCHEMA legacy CASCADE;', 'COMMIT;', "NOTIFY pgrst, 'reload schema';", '']
    return '\n'.join(out)


def extract_files(archive, target):
    """Раскладывает только картинки: посторонние файлы из бакетов в веб-каталог не попадают."""
    files, skipped = set(), []
    root = os.path.realpath(target)
    with zipfile.ZipFile(archive) as z:
        for info in z.infolist():
            if info.is_dir():
                continue
            parts = info.filename.split('/')[1:]  # первый сегмент — id старого проекта
            if (len(parts) < 2 or parts[0] not in BUCKETS or any(p in ('', '.', '..') for p in parts)
                    or os.path.splitext(parts[-1])[1].lower() not in IMAGE_EXT):
                skipped.append(info.filename)
                continue
            key = '/'.join([BUCKETS[parts[0]], *parts[1:]])
            path = os.path.join(root, key)
            os.makedirs(os.path.dirname(path), mode=0o755, exist_ok=True)
            with z.open(info) as src, open(path, 'wb') as dst:
                shutil.copyfileobj(src, dst)
            os.chmod(path, 0o644)
            files.add(key)
    return files, skipped


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('dump')
    ap.add_argument('archive')
    ap.add_argument('--storage', required=True)
    ap.add_argument('--sql', required=True)
    args = ap.parse_args()
    os.umask(0o022)

    creates, copies = read_dump(args.dump)
    with open(args.sql, 'w', encoding='utf-8') as f:
        f.write(build_sql(creates, copies))
    files, skipped = extract_files(args.archive, args.storage)

    refs = {m for t in TABLES for row in copies[t][1] for m in MEDIA_REF.findall(row)}
    missing = sorted(r for r in refs if urllib.parse.unquote(r[len('/media/'):]) not in files)

    print(f'SQL: {args.sql}')
    print(f'Файлов разложено: {len(files)} → {args.storage}')
    print(f'Пропущено (не картинки): {len(skipped)}', *skipped, sep='\n  ')
    print(f'В базе есть ссылки, а файлов в архиве нет: {len(missing)}', *missing, sep='\n  ')


if __name__ == '__main__':
    main()
