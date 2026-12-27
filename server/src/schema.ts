/**
 * Tabel jurnal dan naskah. Akun, sesi, dan audit ada di base/schema.ts.
 *
 * Yang sudah terbit disalin ke `articles`. Halaman umum hanya membaca tabel itu, sehingga naskah yang belum terbit
 * tidak bisa muncul di sana. Menghapus akun ikut menghapus naskahnya, tetapi artikel dan tinjauan selesai tetap ada.
 */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS profiles (
  user_id     INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  affiliation TEXT NOT NULL,
  orcid       TEXT
) STRICT;

CREATE TABLE IF NOT EXISTS journals (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  code         TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL UNIQUE,
  abbreviation TEXT NOT NULL,
  issn         TEXT UNIQUE,
  scope        TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS issues (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  journal_id INTEGER NOT NULL REFERENCES journals (id),
  volume     INTEGER NOT NULL,
  number     INTEGER NOT NULL,
  year       INTEGER NOT NULL,
  title      TEXT NOT NULL,
  UNIQUE (journal_id, volume, number)
) STRICT;

CREATE TABLE IF NOT EXISTS manuscripts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id  INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  journal_id INTEGER NOT NULL REFERENCES journals (id),
  status     TEXT NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS manuscripts_author ON manuscripts (author_id);

CREATE TABLE IF NOT EXISTS manuscript_authors (
  manuscript_id INTEGER NOT NULL REFERENCES manuscripts (id) ON DELETE CASCADE,
  position      INTEGER NOT NULL,
  name          TEXT NOT NULL,
  affiliation   TEXT NOT NULL,
  orcid         TEXT,
  PRIMARY KEY (manuscript_id, position)
) STRICT, WITHOUT ROWID;

-- submitted_at kosong berarti salinan kerja yang baru boleh dilihat penulisnya.
CREATE TABLE IF NOT EXISTS versions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  manuscript_id INTEGER NOT NULL REFERENCES manuscripts (id) ON DELETE CASCADE,
  number        INTEGER NOT NULL,
  title         TEXT NOT NULL,
  abstract      TEXT NOT NULL,
  keywords      TEXT NOT NULL,
  body          TEXT NOT NULL,
  reply         TEXT NOT NULL,
  submitted_at  INTEGER,
  UNIQUE (manuscript_id, number)
) STRICT;

CREATE TABLE IF NOT EXISTS reviews (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  version_id       INTEGER NOT NULL REFERENCES versions (id) ON DELETE CASCADE,
  reviewer_id      INTEGER REFERENCES users (id) ON DELETE SET NULL,
  status           TEXT NOT NULL CHECK (status IN ('waiting', 'done', 'declined', 'cancelled')),
  due_at           INTEGER NOT NULL,
  recommendation   TEXT,
  originality      INTEGER,
  method           INTEGER,
  clarity          INTEGER,
  comments         TEXT,
  private_comments TEXT,
  UNIQUE (version_id, reviewer_id)
) STRICT;

CREATE INDEX IF NOT EXISTS reviews_reviewer ON reviews (reviewer_id);

CREATE TABLE IF NOT EXISTS decisions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  version_id INTEGER NOT NULL REFERENCES versions (id) ON DELETE CASCADE,
  editor_id  INTEGER REFERENCES users (id) ON DELETE SET NULL,
  decision   TEXT NOT NULL CHECK (decision IN ('accept', 'revise', 'reject')),
  letter     TEXT NOT NULL,
  created_at INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS articles (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  manuscript_id INTEGER UNIQUE REFERENCES manuscripts (id) ON DELETE SET NULL,
  issue_id      INTEGER NOT NULL REFERENCES issues (id),
  local_id      TEXT NOT NULL UNIQUE,
  title         TEXT NOT NULL,
  abstract      TEXT NOT NULL,
  keywords      TEXT NOT NULL,
  body          TEXT NOT NULL,
  first_page    INTEGER NOT NULL,
  last_page     INTEGER NOT NULL,
  published_at  INTEGER NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS articles_issue ON articles (issue_id);

-- Orang yang punya halaman penulis. Tidak terhubung ke akun mana pun.
CREATE TABLE IF NOT EXISTS people (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  key         TEXT NOT NULL,
  name        TEXT NOT NULL,
  affiliation TEXT NOT NULL,
  orcid       TEXT UNIQUE
) STRICT;

CREATE INDEX IF NOT EXISTS people_key ON people (key);

CREATE TABLE IF NOT EXISTS article_authors (
  article_id  INTEGER NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  person_id   INTEGER NOT NULL REFERENCES people (id),
  name        TEXT NOT NULL,
  affiliation TEXT NOT NULL,
  PRIMARY KEY (article_id, position)
) STRICT, WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS article_authors_person ON article_authors (person_id);
`
