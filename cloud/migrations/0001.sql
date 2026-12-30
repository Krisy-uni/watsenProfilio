CREATE TABLE IF NOT EXISTS posts(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('journal','work','concepts')),
 zh TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, location TEXT NOT NULL,
 day TEXT NOT NULL, photos TEXT NOT NULL CHECK(json_valid(photos)), featured INTEGER NOT NULL,
 published INTEGER NOT NULL, updated TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS by_page ON posts(published,kind,day DESC);
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL, relationship TEXT NOT NULL,
 message TEXT NOT NULL, state TEXT DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected')),
 consent_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS by_status ON reviews(state,id);
