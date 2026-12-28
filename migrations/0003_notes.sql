CREATE TABLE notes (
	id TEXT PRIMARY KEY,
	recipe_id TEXT NOT NULL REFERENCES recipes (id),
	rating INTEGER,
	text TEXT,
	servings INTEGER NOT NULL,
	cooked_at TEXT NOT NULL
);
