import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";

/** A stored document and the version it was read at, for conditional writes. */
export interface Stored {
  value: unknown;
  /** Null when nothing is stored yet. */
  version: string | null;
}

/**
 * One JSON document with optimistic concurrency: `save` only writes if the document is still at
 * the version it was read at, so two matches finishing at once cannot overwrite each other.
 */
export interface DocStore {
  load(): Promise<Stored>;
  /** False when someone else wrote first: load again and retry. */
  save(value: unknown, version: string | null): Promise<boolean>;
}

/** Whether this deployment is connected to the Blob store (the project has no Node types). */
export const hasBlobToken = (): boolean =>
  Boolean(
    (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env
      .BLOB_READ_WRITE_TOKEN,
  );

/** A private Vercel Blob. Production has the store's token; everywhere else uses `memoryStore`. */
export function blobStore(pathname: string): DocStore {
  return {
    async load() {
      const res = await get(pathname, { access: "private", useCache: false });
      if (!res || res.statusCode !== 200) return { value: null, version: null };
      const value: unknown = await new Response(res.stream).json().catch(() => null);
      return { value, version: res.blob.etag };
    },
    async save(value, version) {
      try {
        await put(pathname, JSON.stringify(value), {
          access: "private",
          contentType: "application/json",
          addRandomSuffix: false,
          ...(version ? { ifMatch: version } : { allowOverwrite: false }),
        });
        return true;
      } catch (error) {
        if (error instanceof BlobPreconditionFailedError) return false;
        // Without a version, a failure means another request created the document first.
        if (!version && error instanceof BlobError) return false;
        throw error;
      }
    },
  };
}

/** Kept in memory, so it lasts until the process restarts. For local dev, previews and tests. */
export function memoryStore(): DocStore {
  let value: unknown = null;
  let version = 0;
  return {
    async load() {
      return { value: structuredClone(value), version: version ? String(version) : null };
    },
    async save(next, expected) {
      if ((expected ?? null) !== (version ? String(version) : null)) return false;
      value = structuredClone(next);
      version++;
      return true;
    },
  };
}
