ALTER TABLE publications ADD COLUMN previous_id INTEGER REFERENCES publications(id);
ALTER TABLE publications ADD COLUMN edition INTEGER NOT NULL DEFAULT 1;
ALTER TABLE publications ADD COLUMN family_id INTEGER REFERENCES publications(id);
CREATE UNIQUE INDEX policy_successor ON publications(previous_id) WHERE previous_id IS NOT NULL;
CREATE INDEX policy_effective ON publications(family_id,edition,starts);
CREATE VIEW current_publications AS SELECT p.* FROM publications p
 WHERE p.state='published' AND p.starts<=date('now') AND (p.expires IS NULL OR p.expires>=date('now'))
 AND NOT EXISTS(SELECT 1 FROM publications newer WHERE newer.family_id=coalesce(p.family_id,p.id)
 AND newer.edition>p.edition AND newer.starts<=date('now') AND newer.state IN ('published','archived'));
ALTER TABLE calendars ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
