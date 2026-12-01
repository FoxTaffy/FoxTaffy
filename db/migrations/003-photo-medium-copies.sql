-- Средняя копия фото мероприятия (до 1600px): крупная плитка не грузит оригинал.
ALTER TABLE con_photos
    ADD COLUMN IF NOT EXISTS medium_url  text,
    ADD COLUMN IF NOT EXISTS medium_path text;

NOTIFY pgrst, 'reload schema';
