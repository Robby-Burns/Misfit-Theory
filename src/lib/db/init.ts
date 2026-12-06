/**
 * Database Initialization (SPEC-001 §16, §17)
 * 
 * Bootstraps PGlite with schema for local development.
 * Only imported in src/lib/db/* and test files.
 */

import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

let pgInstance: PGlite | null = null;

export async function getPGlite(): Promise<PGlite> {
  if (!pgInstance) {
    const path = fileURLToPath(new URL("./schema.sql", import.meta.url));
    const schemaSql = await readFile(path, "utf8");
    pgInstance = await PGlite.create();
    await pgInstance.exec(schemaSql);
  }
  return pgInstance;
}

export function createQueryClient(pg: PGlite) {
  return {
    async query<T = Record<string, unknown>>(sql: string, params?: unknown[]) {
      return pg.query<T>(sql, params);
    },
    async transaction<T>(fn: (tx: PGlite) => Promise<T>) {
      return fn(pg);
    },
  };
}

export async function getDb() {
  const pg = await getPGlite();
  return createQueryClient(pg);
}
