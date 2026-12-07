-- 1. Fontes dos itens

CREATE TABLE IF NOT EXISTS sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL UNIQUE
);

-- 2. Itens do acervo

CREATE TABLE IF NOT EXISTS items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150) NOT NULL,

    category VARCHAR(40) NOT NULL
        CHECK (category IN (
            'Anel',
            'Arma',
            'Armadura',
            'Cajado',
            'Cetro',
            'Equipamento',
            'Item Maravilhoso',
            'Pergaminho',
            'Poção',
            'Varinha'
        )),

    subtype VARCHAR(60),

    rarity VARCHAR(30) NOT NULL
        CHECK (rarity IN (
            'Mundano',
            'Comum',
            'Incomum',
            'Raro',
            'Muito Raro',
            'Lendário',
            'Artefato'
        )),

    source_id UUID NOT NULL
        REFERENCES sources(id)
        ON DELETE RESTRICT,

    requires_attunement BOOLEAN NOT NULL DEFAULT FALSE,

    attunement_requirement TEXT,

    bonus VARCHAR(50),

    charges TEXT,

    recharge TEXT,

    original_type_line TEXT,

    description TEXT NOT NULL,

    page_dmg INTEGER,

    weight NUMERIC(10,3),

    value_gp NUMERIC(12,4),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT items_weight_positive
        CHECK (weight IS NULL OR weight >= 0),

    CONSTRAINT items_value_positive
        CHECK (value_gp IS NULL OR value_gp >= 0),

    CONSTRAINT items_page_positive
        CHECK (page_dmg IS NULL OR page_dmg > 0),

    CONSTRAINT items_source_name_unique
        UNIQUE (source_id, name)
);

-- 3. Configurações reutilizáveis

CREATE TABLE IF NOT EXISTS presets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL,

    description TEXT,

    color VARCHAR(20) NOT NULL DEFAULT 'Dourado'
        CHECK (color IN (
            'Dourado',
            'Azul',
            'Verde',
            'Violeta',
            'Rosa',
            'Vermelho'
        )),

    config JSONB NOT NULL
        CHECK (jsonb_typeof(config) = 'object'),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Fontes selecionadas nos presets

CREATE TABLE IF NOT EXISTS preset_sources (
    preset_id UUID NOT NULL
        REFERENCES presets(id)
        ON DELETE CASCADE,

    source_id UUID NOT NULL
        REFERENCES sources(id)
        ON DELETE RESTRICT,

    PRIMARY KEY (preset_id, source_id)
);

-- 5. Usuários do sistema

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    email VARCHAR(255) NOT NULL,

    display_name VARCHAR(100) NOT NULL,

    password_hash TEXT,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('master', 'player')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Email único, ignorando diferenças entre maiúsculas e minúsculas.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
ON users (LOWER(email));

-- Permite somente um usuário com papel de Mestre.
CREATE UNIQUE INDEX IF NOT EXISTS users_unique_master
ON users (role)
WHERE role = 'master';

-- 6. Loots divulgados

CREATE TABLE IF NOT EXISTS published_loots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150),

    preset_id UUID
        REFERENCES presets(id)
        ON DELETE SET NULL,

    config_snapshot JSONB NOT NULL
        CHECK (jsonb_typeof(config_snapshot) = 'object'),

    gold_gp NUMERIC(12,4) NOT NULL DEFAULT 0,

    gems_gp NUMERIC(12,4) NOT NULL DEFAULT 0,

    art_gp NUMERIC(12,4) NOT NULL DEFAULT 0,

    published_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    published_by UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT published_loots_gold_positive
        CHECK (gold_gp >= 0),

    CONSTRAINT published_loots_gems_positive
        CHECK (gems_gp >= 0),

    CONSTRAINT published_loots_art_positive
        CHECK (art_gp >= 0)
);

-- 7. Itens dos loots divulgados

CREATE TABLE IF NOT EXISTS published_loot_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    loot_id UUID NOT NULL
        REFERENCES published_loots(id)
        ON DELETE CASCADE,

    catalog_item_id UUID
        REFERENCES items(id)
        ON DELETE SET NULL,

    position INTEGER NOT NULL,

    quantity INTEGER NOT NULL DEFAULT 1,

    name_snapshot VARCHAR(150) NOT NULL,

    category_snapshot VARCHAR(40) NOT NULL
        CHECK (category_snapshot IN (
            'Anel',
            'Arma',
            'Armadura',
            'Cajado',
            'Cetro',
            'Equipamento',
            'Item Maravilhoso',
            'Pergaminho',
            'Poção',
            'Varinha'
        )),

    rarity_snapshot VARCHAR(30) NOT NULL
        CHECK (rarity_snapshot IN (
            'Mundano',
            'Comum',
            'Incomum',
            'Raro',
            'Muito Raro',
            'Lendário',
            'Artefato'
        )),

    published_description TEXT,

    CONSTRAINT published_loot_items_position_positive
        CHECK (position >= 0),

    CONSTRAINT published_loot_items_quantity_positive
        CHECK (quantity > 0),

    CONSTRAINT published_loot_items_unique_position
        UNIQUE (loot_id, position)
);


-- ÍNDICES

-- Busca e filtragem do acervo
CREATE INDEX IF NOT EXISTS idx_items_name
ON items (name);

CREATE INDEX IF NOT EXISTS idx_items_category
ON items (category);

CREATE INDEX IF NOT EXISTS idx_items_rarity
ON items (rarity);

CREATE INDEX IF NOT EXISTS idx_items_source
ON items (source_id);

-- Presets
CREATE INDEX IF NOT EXISTS idx_presets_name
ON presets (name);

CREATE INDEX IF NOT EXISTS idx_preset_sources_source
ON preset_sources (source_id);

-- Loots divulgados
CREATE INDEX IF NOT EXISTS idx_published_loots_date
ON published_loots (published_at DESC);

CREATE INDEX IF NOT EXISTS idx_published_loots_preset
ON published_loots (preset_id);

CREATE INDEX IF NOT EXISTS idx_published_loots_user
ON published_loots (published_by);

-- Itens divulgados
CREATE INDEX IF NOT EXISTS idx_published_loot_items_loot
ON published_loot_items (loot_id);

CREATE INDEX IF NOT EXISTS idx_published_loot_items_catalog
ON published_loot_items (catalog_item_id);


-- Atualização automática de updated_at

-- ==========================================
-- ATUALIZAÇÃO AUTOMÁTICA DE updated_at
-- ==========================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


DROP TRIGGER IF EXISTS trg_items_updated_at ON items;

CREATE TRIGGER trg_items_updated_at
BEFORE UPDATE ON items
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();


DROP TRIGGER IF EXISTS trg_presets_updated_at ON presets;

CREATE TRIGGER trg_presets_updated_at
BEFORE UPDATE ON presets
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();


DROP TRIGGER IF EXISTS trg_published_loots_updated_at ON published_loots;

CREATE TRIGGER trg_published_loots_updated_at
BEFORE UPDATE ON published_loots
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- Inserção de dados

INSERT INTO sources (name)
VALUES
    ('Dungeon Master Guide'),
    ('Player Handbook'),
    ('Homebrew'),
    ('Suplementos')
ON CONFLICT (name) DO NOTHING;


-- IMPORTAÇÃO DOS ITENS

CREATE TEMP TABLE temp_items (
    name VARCHAR(150),
    category VARCHAR(40),
    subtype VARCHAR(60),
    rarity VARCHAR(30),
    source_name VARCHAR(100),
    requires_attunement BOOLEAN,
    attunement_requirement TEXT,
    bonus VARCHAR(50),
    charges TEXT,
    recharge TEXT,
    original_type_line TEXT,
    description TEXT,
    page_dmg INTEGER,
    weight NUMERIC(10,3),
    value_gp NUMERIC(12,4)
);


-- Não dá para quebrar linha nesse comando pois ele é um comando psql e não SQL
\copy temp_items (name, category, subtype, rarity, source_name, requires_attunement, attunement_requirement, bonus, charges, recharge, original_type_line, description, page_dmg, weight, value_gp) FROM 'database/seeds/items_db.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER E'\\', ENCODING 'UTF8');

INSERT INTO items (
    name,
    category,
    subtype,
    rarity,
    source_id,
    requires_attunement,
    attunement_requirement,
    bonus,
    charges,
    recharge,
    original_type_line,
    description,
    page_dmg,
    weight,
    value_gp
)
SELECT
    t.name,
    t.category,
    t.subtype,
    t.rarity,
    s.id,
    t.requires_attunement,
    t.attunement_requirement,
    t.bonus,
    t.charges,
    t.recharge,
    t.original_type_line,
    t.description,
    t.page_dmg,
    t.weight,
    t.value_gp
FROM temp_items t
JOIN sources s ON s.name = t.source_name
ON CONFLICT (source_id, name)
DO UPDATE SET
    category = EXCLUDED.category,
    subtype = EXCLUDED.subtype,
    rarity = EXCLUDED.rarity,
    requires_attunement = EXCLUDED.requires_attunement,
    attunement_requirement = EXCLUDED.attunement_requirement,
    bonus = EXCLUDED.bonus,
    charges = EXCLUDED.charges,
    recharge = EXCLUDED.recharge,
    original_type_line = EXCLUDED.original_type_line,
    description = EXCLUDED.description,
    page_dmg = EXCLUDED.page_dmg,
    weight = EXCLUDED.weight,
    value_gp = EXCLUDED.value_gp;