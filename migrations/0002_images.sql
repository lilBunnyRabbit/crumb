CREATE TABLE images (
	id TEXT PRIMARY KEY,
	digest TEXT NOT NULL,
	profile TEXT NOT NULL,
	width INTEGER NOT NULL,
	height INTEGER NOT NULL,
	bytes INTEGER NOT NULL,
	thumbnail_bytes INTEGER NOT NULL,
	created_at TEXT NOT NULL,
	UNIQUE (digest, profile)
);
