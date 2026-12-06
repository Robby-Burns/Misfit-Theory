/**
 * Family Repository (SPEC-001 FR-001, §13)
 * 
 * All family-level queries go through this repository.
 */

import type { QueryClient } from "../query-client";

export interface FamilyRecord {
  id: string;
  displayName: string;
  parentPinHash: string | null;
  retentionDays: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateFamilyInput {
  id: string;
  displayName: string;
  parentPinHash: string | null;
  retentionDays: number;
  now: Date;
}

export interface FamilyRepository {
  findByParentPinHash(pinHash: string): Promise<FamilyRecord | null>;
  findById(id: string): Promise<FamilyRecord | null>;
  create(input: CreateFamilyInput): Promise<FamilyRecord>;
  findAllWithParentPin(): Promise<Array<{ id: string; parentPinHash: string | null }>>;
}

interface FamilyRow {
  id: string;
  display_name: string;
  parent_pin_hash: string | null;
  retention_days: number;
  created_at: Date | string;
  updated_at: Date | string;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function mapFamily(row: FamilyRow): FamilyRecord {
  return {
    id: row.id,
    displayName: row.display_name,
    parentPinHash: row.parent_pin_hash,
    retentionDays: row.retention_days,
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function mapFamilyForPinLookup(row: { id: string; parent_pin_hash: string | null }): { id: string; parentPinHash: string | null } {
  return {
    id: row.id,
    parentPinHash: row.parent_pin_hash,
  };
}

export function createFamilyRepository(db: QueryClient): FamilyRepository {
  return {
    async findByParentPinHash(pinHash) {
      const result = await db.query<FamilyRow>(
        `select id, display_name, parent_pin_hash, retention_days, created_at, updated_at
         from families
         where parent_pin_hash = $1
         limit 1`,
        [pinHash],
      );
      const row = result.rows[0];
      return row ? mapFamily(row) : null;
    },

    async findById(id) {
      const result = await db.query<FamilyRow>(
        `select id, display_name, parent_pin_hash, retention_days, created_at, updated_at
         from families
         where id = $1
         limit 1`,
        [id],
      );
      const row = result.rows[0];
      return row ? mapFamily(row) : null;
    },

    async create(input) {
      const result = await db.query<FamilyRow>(
        `insert into families (id, display_name, parent_pin_hash, retention_days, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $5)
         returning id, display_name, parent_pin_hash, retention_days, created_at, updated_at`,
        [input.id, input.displayName, input.parentPinHash, input.retentionDays, input.now],
      );
      const row = result.rows[0];
      if (!row) {
        throw new Error("family insert failed");
      }
      return mapFamily(row);
    },

    async findAllWithParentPin() {
      const result = await db.query<{ id: string; parent_pin_hash: string | null }>(
        `select id, parent_pin_hash from families where parent_pin_hash is not null`
      );
      return result.rows.map(mapFamilyForPinLookup);
    },
  };
}
