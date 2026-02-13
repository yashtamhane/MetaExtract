import { openDB, type IDBPDatabase } from 'idb';
import type { ProcessedFile, MetadataResult } from '../types/metadata';

const DB_NAME = 'metaextract';
const DB_VERSION = 1;
const FILES_STORE = 'files';
const SETTINGS_STORE = 'settings';

interface StoredFile {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileBlob: Blob;
  thumbnail: string;
  metadata: MetadataResult | null;
  scrubbed: Blob | null;
  scrubbedMetadata: MetadataResult | null;
  status: string;
  error?: string;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(FILES_STORE)) {
          db.createObjectStore(FILES_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
          db.createObjectStore(SETTINGS_STORE);
        }
      },
    });
  }
  return dbPromise;
}

export async function getPersistEnabled(): Promise<boolean> {
  const db = await getDB();
  const val = await db.get(SETTINGS_STORE, 'persistEnabled');
  return val === true;
}

export async function setPersistEnabled(enabled: boolean): Promise<void> {
  const db = await getDB();
  await db.put(SETTINGS_STORE, enabled, 'persistEnabled');
  if (!enabled) {
    await clearFiles();
  }
}

export async function saveFiles(files: ProcessedFile[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(FILES_STORE, 'readwrite');
  const store = tx.objectStore(FILES_STORE);
  await store.clear();
  for (const pf of files) {
    // Only persist files that are in a stable state
    if (pf.status !== 'analyzed' && pf.status !== 'scrubbed') continue;
    const stored: StoredFile = {
      id: pf.id,
      fileName: pf.file.name,
      fileType: pf.file.type,
      fileSize: pf.file.size,
      fileBlob: pf.file,
      thumbnail: pf.thumbnail,
      metadata: pf.metadata,
      scrubbed: pf.scrubbed,
      scrubbedMetadata: pf.scrubbedMetadata,
      status: pf.status,
      error: pf.error,
    };
    await store.put(stored);
  }
  await tx.done;
}

export async function loadFiles(): Promise<ProcessedFile[]> {
  const db = await getDB();
  const stored: StoredFile[] = await db.getAll(FILES_STORE);
  return stored.map((s) => ({
    id: s.id,
    file: new File([s.fileBlob], s.fileName, { type: s.fileType }),
    thumbnail: s.thumbnail,
    metadata: s.metadata,
    scrubbed: s.scrubbed,
    scrubbedMetadata: s.scrubbedMetadata,
    status: s.status as ProcessedFile['status'],
    error: s.error,
  }));
}

export async function clearFiles(): Promise<void> {
  const db = await getDB();
  await db.clear(FILES_STORE);
}
