/**
 * Storage Module Public API
 *
 * Exports only the adapter interface and factory.
 * Implementation details are hidden behind the boundary.
 */

export {
  type StorageAdapter,
  createStorageAdapter,
  createLocalStorageAdapter,
  createVercelBlobAdapter,
  getRetentionDays,
} from './adapter';
