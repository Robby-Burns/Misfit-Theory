/**
 * Storage Adapter Boundary (SPEC-001 §16, §17, D-015)
 *
 * Separates local signed-URL/TTL behavior from Vercel Blob.
 * Enforced by import lint rule like src/lib/ai/* and src/lib/db/*.
 * No live Blob credentials or production access in this run.
 */

export interface StorageAdapter {
  readonly name: string;

  /**
   * Generate a signed upload URL for a worksheet image.
   */
  getUploadUrl(params: {
    familyId: string;
    childId: string;
    filename: string;
    contentType: 'image/jpeg' | 'image/png' | 'image/webp';
    maxSizeBytes: number;
  }): Promise<{ uploadUrl: string; headers: Record<string, string>; objectKey: string }>;

  /**
   * Generate a signed read URL for a worksheet image.
   */
  getReadUrl(params: {
    familyId: string;
    childId: string;
    objectKey: string;
    ttlSeconds: number;
  }): Promise<{ readUrl: string; expiresAt: Date }>;

  /**
   * Delete an object (used for TTL purge).
   */
  deleteObject(params: { familyId: string; childId: string; objectKey: string }): Promise<void>;

  /**
   * List objects for a child (used for audit/cleanup).
   */
  listObjects(params: {
    familyId: string;
    childId: string;
    prefix?: string;
  }): Promise<Array<{ key: string; size: number; lastModified: Date }>>;
}

/**
 * Local storage adapter for development/testing.
 * Uses filesystem with signed URL simulation and TTL tracking.
 */
export function createLocalStorageAdapter(): StorageAdapter {
  // In a real implementation, this would use a local file store
  // with a token-based signed URL system and TTL cleanup job.
  // For this run, we return a mock that satisfies the interface.
  return {
    name: 'local',

    async getUploadUrl({ familyId, childId, filename, contentType, maxSizeBytes: _maxSizeBytes }) {
      const objectKey = `${familyId}/${childId}/${Date.now()}-${filename}`;
      return {
        uploadUrl: `/api/storage/upload/${objectKey}`,
        headers: { 'Content-Type': contentType },
        objectKey,
      };
    },

    async getReadUrl({ familyId: _familyId, childId: _childId, objectKey, ttlSeconds }) {
      const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
      return {
        readUrl: `/api/storage/read/${objectKey}?expires=${expiresAt.toISOString()}`,
        expiresAt,
      };
    },

    async deleteObject({ objectKey }) {
      // In local dev, this would delete from filesystem
      console.log(`[local-storage] Would delete: ${objectKey}`);
    },

    async listObjects({ familyId: _familyId, childId: _childId, prefix: _prefix }) {
      // In local dev, this would list from filesystem
      return [];
    },
  };
}

/**
 * Vercel Blob storage adapter (production).
 * Only used when deployed to Vercel with BLOB_READ_WRITE_TOKEN.
 */
export function createVercelBlobAdapter(): StorageAdapter {
  // TODO: Implement with @vercel/blob SDK
  // Import only here, never in business logic
  throw new Error('Vercel Blob adapter not implemented — use local adapter for development');
}

/**
 * Factory function to create the configured storage adapter.
 * Selected via STORAGE_ADAPTER environment variable.
 */
export function createStorageAdapter(): StorageAdapter {
  const adapterName = process.env.STORAGE_ADAPTER ?? 'local';

  switch (adapterName) {
    case 'vercel-blob':
      return createVercelBlobAdapter();
    case 'local':
    default:
      return createLocalStorageAdapter();
  }
}

/**
 * Retention configuration (SPEC-001 §13, Q-004).
 * Parent-configurable, defaults to 30 days.
 */
export function getRetentionDays(): number {
  const days = process.env.RETENTION_DAYS;
  return days ? parseInt(days, 10) : 30;
}
