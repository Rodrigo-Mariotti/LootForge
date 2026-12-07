ALTER TABLE published_loot_items
ADD COLUMN IF NOT EXISTS catalog_description_snapshot TEXT;
