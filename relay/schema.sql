-- Appareils abonnés aux rappels (abonnement Web Push du navigateur) et rappels à venir.
CREATE TABLE IF NOT EXISTS subs (id TEXT PRIMARY KEY, sub TEXT NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rem (
  sub TEXT NOT NULL,
  id TEXT NOT NULL,
  at INTEGER NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  urgent INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (sub, id)
);
CREATE INDEX IF NOT EXISTS rem_at ON rem (at);
