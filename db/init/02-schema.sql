-- FOXTAFFY.GAY — схема базы данных.
-- Ссылки на файлы хранятся относительными: /media/<bucket>/<путь>.
BEGIN;

-- ── Галерея ───────────────────────────────────────────────

CREATE TABLE persons (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    nickname    text        NOT NULL UNIQUE CHECK (btrim(nickname) <> ''),
    avatar_url  text,
    is_friend   boolean     NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE fursonas (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id   uuid        REFERENCES persons(id) ON DELETE SET NULL,
    name        text        NOT NULL UNIQUE CHECK (btrim(name) <> ''),
    avatar_url  text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tags (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    name        text        NOT NULL UNIQUE CHECK (btrim(name) <> ''),
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE arts (
    id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    title          text        NOT NULL CHECK (btrim(title) <> ''),
    image_url      text        NOT NULL,
    thumbnail_url  text,
    is_nsfw        boolean     NOT NULL DEFAULT false,
    upload_date    timestamptz NOT NULL DEFAULT now()
);

-- Художника с артами удалить нельзя: иначе арт молча пропадал из галереи.
CREATE TABLE art_collaborators (
    art_id     uuid NOT NULL REFERENCES arts(id)    ON DELETE CASCADE,
    person_id  uuid NOT NULL REFERENCES persons(id) ON DELETE RESTRICT,
    role       text NOT NULL DEFAULT 'artist' CHECK (role IN ('main_artist', 'artist')),
    PRIMARY KEY (art_id, person_id)
);

CREATE TABLE art_fursonas (
    art_id         uuid    NOT NULL REFERENCES arts(id)     ON DELETE CASCADE,
    fursona_id     uuid    NOT NULL REFERENCES fursonas(id) ON DELETE CASCADE,
    display_order  integer NOT NULL DEFAULT 1,
    PRIMARY KEY (art_id, fursona_id)
);

CREATE TABLE art_tags (
    art_id  uuid NOT NULL REFERENCES arts(id) ON DELETE CASCADE,
    tag_id  uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (art_id, tag_id)
);

CREATE UNIQUE INDEX art_one_main_artist       ON art_collaborators (art_id) WHERE role = 'main_artist';
CREATE INDEX art_collaborators_person_idx     ON art_collaborators (person_id);
CREATE INDEX art_fursonas_fursona_idx         ON art_fursonas (fursona_id);
CREATE INDEX art_tags_tag_idx                 ON art_tags (tag_id);
CREATE INDEX fursonas_person_idx              ON fursonas (person_id);
CREATE INDEX arts_upload_date_idx             ON arts (upload_date DESC);

-- ── Мероприятия ───────────────────────────────────────────

CREATE TABLE cons (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),

    name                text        NOT NULL CHECK (char_length(btrim(name)) >= 2),
    slug                text        NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    subtitle            text,
    description         text,
    event_type          text        NOT NULL DEFAULT 'convention' CHECK (event_type IN
                          ('convention', 'market', 'festival', 'meetup', 'party', 'workshop', 'other')),

    event_date          date        NOT NULL,
    event_end_date      date        CHECK (event_end_date >= event_date),
    announced_date      date,

    location            text        NOT NULL,
    city                text,
    country             text        DEFAULT 'Россия',
    official_website    text        CHECK (official_website ~* '^https?://'),

    -- Статус участия и роли одним списком, например {attended,vip}
    attendance_status   text[]      NOT NULL DEFAULT '{planning}' CHECK (attendance_status <@ ARRAY
                          ['planning', 'registered', 'ticket_purchased', 'vip', 'sponsor',
                           'volunteer', 'attended', 'missed', 'cancelled']),

    avatar_url          text,
    meta_image          text,
    meta_title          text,
    meta_description    text,
    photos_folder       text        CHECK (photos_folder !~ '/'),

    expected_visitors   integer     CHECK (expected_visitors >= 0),
    attendees_count     integer     CHECK (attendees_count >= 0),
    has_dealers_den     boolean     NOT NULL DEFAULT false,
    has_art_show        boolean     NOT NULL DEFAULT false,
    has_fursuit_parade  boolean     NOT NULL DEFAULT false,
    has_competitions    boolean     NOT NULL DEFAULT false,

    entrance_fee        numeric(10,2) NOT NULL DEFAULT 0 CHECK (entrance_fee >= 0),
    total_spent         numeric(10,2) NOT NULL DEFAULT 0 CHECK (total_spent >= 0),
    purchases_summary   text,

    review_completed    boolean     NOT NULL DEFAULT false,
    my_review           text,
    conclusion          text,
    pros                text[]      NOT NULL DEFAULT '{}',
    cons_text           text[]      NOT NULL DEFAULT '{}',
    my_rating           smallint    CHECK (my_rating           BETWEEN 1 AND 5),
    rating_organization smallint    CHECK (rating_organization BETWEEN 1 AND 5),
    rating_program      smallint    CHECK (rating_program      BETWEEN 1 AND 5),
    rating_atmosphere   smallint    CHECK (rating_atmosphere   BETWEEN 1 AND 5),
    rating_location     smallint    CHECK (rating_location     BETWEEN 1 AND 5),
    rating_participants smallint    CHECK (rating_participants BETWEEN 1 AND 5),
    rating_food         smallint    CHECK (rating_food         BETWEEN 1 AND 5)
);

CREATE INDEX cons_event_date_idx ON cons (event_date DESC);

CREATE TABLE con_links (
    id             uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
    con_id         uuid    NOT NULL REFERENCES cons(id) ON DELETE CASCADE,
    link_type      text    NOT NULL,
    title          text    NOT NULL,
    url            text    NOT NULL CHECK (url ~* '^https?://'),
    icon_class     text,
    display_order  integer NOT NULL DEFAULT 0,
    is_active      boolean NOT NULL DEFAULT true
);

CREATE TABLE con_features (
    id             uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
    con_id         uuid    NOT NULL REFERENCES cons(id) ON DELETE CASCADE,
    feature_type   text    NOT NULL,
    title          text    NOT NULL,
    description    text,
    icon_class     text,
    is_featured    boolean NOT NULL DEFAULT false,
    display_order  integer NOT NULL DEFAULT 0
);

CREATE TABLE con_photos (
    id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    con_id          uuid        NOT NULL REFERENCES cons(id) ON DELETE CASCADE,
    created_at      timestamptz NOT NULL DEFAULT now(),
    image_url       text        NOT NULL,
    thumbnail_url   text,
    medium_url      text,       -- копия до 1600px для крупной плитки
    medium_path     text,
    caption         text,
    is_featured     boolean     NOT NULL DEFAULT false,
    display_order   integer     NOT NULL DEFAULT 0,
    file_path       text,       -- ключ в бакете convent, нужен для удаления файла
    thumbnail_path  text,
    file_size       integer     CHECK (file_size >= 0),
    file_name       text,
    UNIQUE (con_id, image_url)
);

CREATE TABLE con_purchases (
    id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    con_id        uuid          NOT NULL REFERENCES cons(id) ON DELETE CASCADE,
    item_name     text          NOT NULL CHECK (btrim(item_name) <> ''),
    price         numeric(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    image_url     text,
    purchased_at  timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX con_links_con_idx     ON con_links (con_id, display_order);
CREATE INDEX con_features_con_idx  ON con_features (con_id, display_order);
CREATE INDEX con_photos_con_idx    ON con_photos (con_id, display_order);
CREATE INDEX con_purchases_con_idx ON con_purchases (con_id);

-- ── Триггеры ──────────────────────────────────────────────

CREATE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END $$;

CREATE TRIGGER cons_touch BEFORE UPDATE ON cons
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE FUNCTION recalculate_total_spent() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    target uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.con_id ELSE NEW.con_id END;
BEGIN
    UPDATE cons
       SET total_spent = (SELECT COALESCE(sum(price), 0) FROM con_purchases WHERE con_id = target)
     WHERE id = target;
    RETURN NULL;
END $$;

CREATE TRIGGER con_purchases_total AFTER INSERT OR UPDATE OR DELETE ON con_purchases
    FOR EACH ROW EXECUTE FUNCTION recalculate_total_spent();

-- ── Права ─────────────────────────────────────────────────
-- Доступ разграничен только грантами: anon читает, app_admin пишет.

GRANT USAGE ON SCHEMA public TO anon, app_admin;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_admin;

COMMIT;
