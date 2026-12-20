-- Add independent regional voice selection & volume gain settings for teacher and praise roles
ALTER TABLE parent_settings ADD COLUMN teacher_region TEXT NOT NULL DEFAULT 'north';
ALTER TABLE parent_settings ADD COLUMN praise_region TEXT NOT NULL DEFAULT 'south';
ALTER TABLE parent_settings ADD COLUMN teacher_volume REAL NOT NULL DEFAULT 1.0;
ALTER TABLE parent_settings ADD COLUMN praise_volume REAL NOT NULL DEFAULT 1.0;
