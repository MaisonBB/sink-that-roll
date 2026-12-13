-- D1 database "sink-that-roll-creators": creator / influencer applications from the website.
CREATE TABLE IF NOT EXISTS creators (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  platform TEXT NOT NULL,
  handle TEXT NOT NULL,
  profile_url TEXT,
  followers TEXT,
  other_handles TEXT,
  collab TEXT,
  rate TEXT,
  idea TEXT,
  location TEXT,
  visitor_country TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT,
  emailed INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS creators_created ON creators(created_at);
CREATE INDEX IF NOT EXISTS creators_email ON creators(email);
