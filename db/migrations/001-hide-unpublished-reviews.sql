-- Неопубликованный обзор прошедшего мероприятия не должен читаться через /rest/v1/.
-- Посетители (anon) читают представление cons_public, к таблице cons доступа у них нет.
-- Скрипт можно выполнять повторно: deploy.sh прогоняет все миграции при каждой выкладке.
BEGIN;

CREATE OR REPLACE FUNCTION review_hidden(c cons) RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT NOT c.review_completed
       AND coalesce(c.event_end_date, c.event_date) < (now() AT TIME ZONE 'Europe/Moscow')::date
$$;

CREATE OR REPLACE VIEW cons_public AS
SELECT c.id, c.created_at, c.updated_at, c.name, c.slug, c.subtitle, c.description, c.event_type,
       c.event_date, c.event_end_date, c.announced_date, c.location, c.city, c.country, c.official_website,
       c.attendance_status, c.avatar_url, c.meta_image, c.meta_title, c.meta_description, c.photos_folder,
       c.expected_visitors, c.attendees_count,
       c.has_dealers_den, c.has_art_show, c.has_fursuit_parade, c.has_competitions,
       c.entrance_fee,
       CASE WHEN h.hidden THEN 0::numeric(10,2) ELSE c.total_spent END                    AS total_spent,
       CASE WHEN h.hidden THEN NULL ELSE c.purchases_summary END                          AS purchases_summary,
       c.review_completed,
       CASE WHEN h.hidden THEN NULL ELSE c.my_review END                                  AS my_review,
       CASE WHEN h.hidden THEN NULL ELSE c.conclusion END                                 AS conclusion,
       CASE WHEN h.hidden THEN '{}'::text[] ELSE c.pros END                               AS pros,
       CASE WHEN h.hidden THEN '{}'::text[] ELSE c.cons_text END                          AS cons_text,
       CASE WHEN h.hidden THEN NULL ELSE c.my_rating END                                  AS my_rating,
       CASE WHEN h.hidden THEN NULL ELSE c.rating_organization END                        AS rating_organization,
       CASE WHEN h.hidden THEN NULL ELSE c.rating_program END                             AS rating_program,
       CASE WHEN h.hidden THEN NULL ELSE c.rating_atmosphere END                          AS rating_atmosphere,
       CASE WHEN h.hidden THEN NULL ELSE c.rating_location END                            AS rating_location,
       CASE WHEN h.hidden THEN NULL ELSE c.rating_participants END                        AS rating_participants,
       CASE WHEN h.hidden THEN NULL ELSE c.rating_food END                                AS rating_food
  FROM cons c
 CROSS JOIN LATERAL (SELECT review_hidden(c) AS hidden) h;

-- Покупки скрытого обзора: политика строк. Представление выше читает cons правами владельца.
CREATE OR REPLACE FUNCTION purchases_visible(target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT NOT review_hidden(c) FROM cons c WHERE c.id = target
$$;

ALTER TABLE con_purchases ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS purchases_public ON con_purchases;
DROP POLICY IF EXISTS purchases_admin  ON con_purchases;
CREATE POLICY purchases_public ON con_purchases FOR SELECT TO anon USING (purchases_visible(con_id));
CREATE POLICY purchases_admin  ON con_purchases FOR ALL TO app_admin USING (true) WITH CHECK (true);

GRANT SELECT ON cons_public TO anon;
REVOKE SELECT ON cons FROM anon;

COMMIT;

NOTIFY pgrst, 'reload schema';
