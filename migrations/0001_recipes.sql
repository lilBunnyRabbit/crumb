CREATE TABLE recipes (
	id TEXT PRIMARY KEY,
	slug TEXT NOT NULL UNIQUE,
	title TEXT NOT NULL,
	recipe_json TEXT NOT NULL,
	revision INTEGER NOT NULL DEFAULT 1,
	updated_at TEXT NOT NULL,
	idempotency_key TEXT NOT NULL UNIQUE,
	request_hash TEXT NOT NULL
);
