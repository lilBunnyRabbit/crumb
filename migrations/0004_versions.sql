ALTER TABLE recipes ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE recipes ADD COLUMN version_change TEXT;
ALTER TABLE recipes ADD COLUMN version_since TEXT;
UPDATE recipes SET version_since = updated_at;
CREATE TABLE recipe_revisions (
	recipe_id TEXT NOT NULL REFERENCES recipes (id),
	revision INTEGER NOT NULL,
	recipe_json TEXT NOT NULL,
	updated_at TEXT NOT NULL,
	version INTEGER NOT NULL,
	version_change TEXT,
	version_since TEXT,
	PRIMARY KEY (recipe_id, revision)
);
ALTER TABLE notes ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
