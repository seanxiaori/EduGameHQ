-- Preserve the three pilot flags and store new titles by stable slug.
ALTER TABLE family_learning ADD COLUMN activities TEXT NOT NULL DEFAULT '[]';
