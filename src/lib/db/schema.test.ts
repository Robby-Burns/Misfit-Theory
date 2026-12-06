import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';

const SCHEMA_PATH = fileURLToPath(new URL('./schema.sql', import.meta.url));
const SCHEMA_DISPLAY_PATH = 'src/lib/db/schema.sql';

const AC_1_1_1_TABLES = [
  'assignments',
  'activity_performances',
  'concept_mastery',
  'mastery_evidence',
  'misconception_logs',
  'ocr_extractions',
  'tutor_sessions',
  'economy_ledger',
  'trophy_artifacts',
  'campaigns',
];

const D_013_TABLES = [
  'families',
  'child_profiles',
  'sessions',
  'concepts',
  'concept_prerequisites',
  'homework_sessions',
  'homework_items',
  'spaced_repetition_schedule',
  'audit_logs',
  'telemetry_events',
  'family_coop_expeditions',
];

const REQUIRED_TABLES = [...AC_1_1_1_TABLES, ...D_013_TABLES, 'concept_aliases'];

const REQUIRED_GRADE_LEVELS = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

interface TableRow {
  table_name: string;
}

interface ColumnRow {
  table_name: string;
  column_name: string;
  is_nullable: 'YES' | 'NO';
  column_default: string | null;
}

interface IndexRow {
  indexdef: string;
}

interface ConceptRow {
  canonical_key: string;
  canonical_name: string;
  subject: string;
  grade_level: string;
}

interface PrerequisiteRow {
  concept_key: string;
  prerequisite_key: string;
}

interface AliasRow {
  alias: string;
  concept_key: string;
}

interface SeedSnapshot {
  concepts: Array<{
    canonicalKey: string;
    canonicalName: string;
    subject: string;
    gradeLevel: string;
  }>;
  prerequisites: Array<{
    conceptKey: string;
    prerequisiteKey: string;
  }>;
  aliases: Array<{
    alias: string;
    conceptKey: string;
  }>;
}

async function applySchema(db: PGlite): Promise<void> {
  let schemaSql: string;

  try {
    schemaSql = await readFile(SCHEMA_PATH, 'utf8');
  } catch (error) {
    throw new Error(
      `Expected ${SCHEMA_DISPLAY_PATH} to exist so the AC-1.1.1 migration can run in PGlite.`,
      { cause: error }
    );
  }

  await db.exec(schemaSql);
}

async function readSeed(db: PGlite): Promise<SeedSnapshot> {
  const concepts = await db.query<ConceptRow>(`
    select canonical_key, canonical_name, subject, grade_level
    from concepts
    order by canonical_key
  `);

  const prerequisites = await db.query<PrerequisiteRow>(`
    select
      concept.canonical_key as concept_key,
      prerequisite.canonical_key as prerequisite_key
    from concept_prerequisites
    join concepts as concept
      on concept.id = concept_prerequisites.concept_id
    join concepts as prerequisite
      on prerequisite.id = concept_prerequisites.prerequisite_concept_id
    order by concept_key, prerequisite_key
  `);

  const aliases = await db.query<AliasRow>(`
    select concept_aliases.alias, concepts.canonical_key as concept_key
    from concept_aliases
    join concepts on concepts.id = concept_aliases.concept_id
    order by concept_aliases.alias, concept_key
  `);

  return {
    concepts: concepts.rows.map(row => ({
      canonicalKey: row.canonical_key,
      canonicalName: row.canonical_name,
      subject: row.subject,
      gradeLevel: String(row.grade_level),
    })),
    prerequisites: prerequisites.rows.map(row => ({
      conceptKey: row.concept_key,
      prerequisiteKey: row.prerequisite_key,
    })),
    aliases: aliases.rows.map(row => ({
      alias: row.alias,
      conceptKey: row.concept_key,
    })),
  };
}

async function assertMinimalPhaseOneInsertsWork(db: PGlite): Promise<void> {
  const familyId = '00000000-0000-4000-8000-000000000101';
  const childId = '00000000-0000-4000-8000-000000000102';
  const conceptId = '00000000-0000-4000-8000-000000000103';
  const masteryId = '00000000-0000-4000-8000-000000000104';
  const evidenceId = '00000000-0000-4000-8000-000000000105';

  await db.query('insert into families (id, display_name) values ($1, $2)', [
    familyId,
    'Dormant Column Probe',
  ]);
  await db.query(
    `insert into child_profiles (id, family_id, display_name, grade_level)
     values ($1, $2, $3, $4)`,
    [childId, familyId, 'Probe Child', 'K']
  );
  await db.query(
    `insert into concepts (id, canonical_key, canonical_name, subject, grade_level)
     values ($1, $2, $3, $4, $5)`,
    [conceptId, 'phase-one-probe', 'Phase One Probe', 'math', 'K']
  );
  await db.query(
    `insert into concept_mastery (id, family_id, child_id, concept_id)
     values ($1, $2, $3, $4)`,
    [masteryId, familyId, childId, conceptId]
  );
  await db.query(
    `insert into mastery_evidence (id, family_id, child_id, concept_id)
     values ($1, $2, $3, $4)`,
    [evidenceId, familyId, childId, conceptId]
  );
}

function assertSeedIsCanonicalAndDeterministic(seed: SeedSnapshot): void {
  const gradeLevels = new Set(seed.concepts.map(concept => concept.gradeLevel));
  const missingGradeLevels = REQUIRED_GRADE_LEVELS.filter(
    gradeLevel => !gradeLevels.has(gradeLevel)
  );

  expect(missingGradeLevels).toEqual([]);
  expect(seed.concepts.length).toBeGreaterThanOrEqual(REQUIRED_GRADE_LEVELS.length);
  expect(new Set(seed.concepts.map(concept => concept.canonicalKey)).size).toBe(
    seed.concepts.length
  );
  expect(
    seed.concepts.every(
      concept =>
        concept.canonicalKey.trim().length > 0 &&
        concept.canonicalName.trim().length > 0 &&
        concept.subject.trim().length > 0
    )
  ).toBe(true);

  expect(seed.prerequisites.length).toBeGreaterThan(0);
  expect(
    seed.prerequisites.every(
      prerequisite => prerequisite.conceptKey !== prerequisite.prerequisiteKey
    )
  ).toBe(true);

  expect(seed.aliases.length).toBeGreaterThan(0);
  expect(seed.aliases.every(alias => alias.alias.trim().length > 0)).toBe(true);
  const normalizedAliases = seed.aliases.map(alias => alias.alias.toLowerCase());
  expect(new Set(normalizedAliases).size).toBe(normalizedAliases.length);
}

describe('AC-1.1.1 complete Day-1 schema', () => {
  it('applies the complete migration, required relations, indexes, safe dormant columns, and deterministic K-12 seed', async () => {
    const firstDb = await PGlite.create();
    let secondDb: PGlite | undefined;

    try {
      const probe = await firstDb.query<{ ok: number }>('select 1 as ok');
      expect(probe.rows[0]?.ok).toBe(1);

      await applySchema(firstDb);

      const firstSeed = await readSeed(firstDb);
      assertSeedIsCanonicalAndDeterministic(firstSeed);

      const tables = await firstDb.query<TableRow>(`
        select table_name
        from information_schema.tables
        where table_schema = 'public' and table_type = 'BASE TABLE'
        order by table_name
      `);
      const tableNames = tables.rows.map(row => row.table_name);
      expect(tableNames).toEqual(expect.arrayContaining(REQUIRED_TABLES));

      const columns = await firstDb.query<ColumnRow>(`
        select table_name, column_name, is_nullable, column_default
        from information_schema.columns
        where table_schema = 'public'
      `);
      expect(
        columns.rows.find(
          column =>
            column.table_name === 'economy_ledger' && column.column_name === 'idempotency_key'
        )
      ).toBeDefined();

      const indexes = await firstDb.query<IndexRow>(`
        select indexdef
        from pg_indexes
        where schemaname = 'public'
      `);
      const indexDefinitions = indexes.rows.map(row => row.indexdef).join('\n');
      expect(indexDefinitions).toMatch(/\(family_id, child_id, concept_id\)/);
      expect(indexDefinitions).toMatch(/next_review_at/);

      await assertMinimalPhaseOneInsertsWork(firstDb);

      secondDb = await PGlite.create();
      await applySchema(secondDb);
      const secondSeed = await readSeed(secondDb);
      expect(secondSeed).toEqual(firstSeed);
    } finally {
      await firstDb.close();
      if (secondDb) {
        await secondDb.close();
      }
    }
  }, 30_000);
});
