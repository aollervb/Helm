/**
 * Platform-agnostic types for the storage service.
 * Components use these; platform code translates to/from native types.
 */

export interface StorageDirEntry {
  name: string;
  isDirectory: boolean;
  isFile: boolean;
}
