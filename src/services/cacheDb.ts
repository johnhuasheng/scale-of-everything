const DB_NAME = 'scale-of-everything-db';
const DB_VERSION = 1;
const STORE_GEOMETRY = 'geometry-buffers';
const STORE_USER = 'user-data';

let dbPromise: Promise<IDBDatabase> | null = null;

function openCacheDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_GEOMETRY)) {
        db.createObjectStore(STORE_GEOMETRY);
      }
      if (!db.objectStoreNames.contains(STORE_USER)) {
        db.createObjectStore(STORE_USER);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export interface CachedPointCloud {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  extraLines?: Float32Array;
}

export async function getCachedPointCloud(key: string): Promise<CachedPointCloud | null> {
  try {
    const db = await openCacheDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_GEOMETRY, 'readonly');
      const store = tx.objectStore(STORE_GEOMETRY);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as CachedPointCloud) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function setCachedPointCloud(key: string, data: CachedPointCloud): Promise<void> {
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_GEOMETRY, 'readwrite');
      const store = tx.objectStore(STORE_GEOMETRY);
      store.put(data, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Non-fatal if browser blocks private-mode IndexedDB
  }
}

export async function loadSavedCustomTours<T>(fallback: T): Promise<T> {
  try {
    const db = await openCacheDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_USER, 'readonly');
      const req = tx.objectStore(STORE_USER).get('custom-tours');
      req.onsuccess = () => resolve((req.result as T) ?? fallback);
      req.onerror = () => resolve(fallback);
    });
  } catch {
    return fallback;
  }
}

export async function persistCustomTours<T>(tours: T): Promise<void> {
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_USER, 'readwrite');
      tx.objectStore(STORE_USER).put(tours, 'custom-tours');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore storage quota issues
  }
}
