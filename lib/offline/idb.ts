/**
 * Tiny IndexedDB helper for the browser (no dependency). Two stores:
 * - "kv": the offline snapshot (saved offers, last CV);
 * - "queue": actions made without network, replayed when it comes back.
 */
const DB_NAME = "jobradar";
const DB_VERSION = 1;

export type QueuedAction = {
  kind: "save-job";
  jobId: string;
  saved: boolean;
  at: number;
};

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      if (!db.objectStoreNames.contains("queue"))
        db.createObjectStore("queue", { autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  store: "kv" | "queue",
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const request = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const idbAvailable = () => typeof indexedDB !== "undefined";

export const kvGet = <T>(key: string) =>
  run<T | undefined>(
    "kv",
    "readonly",
    (s) => s.get(key) as IDBRequest<T | undefined>,
  );
export const kvSet = (key: string, value: unknown) =>
  run("kv", "readwrite", (s) => s.put(value, key));

export const queuePush = (action: QueuedAction) =>
  run("queue", "readwrite", (s) => s.add(action));
export async function queueTakeAll(): Promise<QueuedAction[]> {
  const items = await run<QueuedAction[]>("queue", "readonly", (s) =>
    s.getAll(),
  );
  await run("queue", "readwrite", (s) => s.clear());
  return items;
}

/** Sign-out: nothing personal stays on the phone. */
export function deleteOfflineData(): Promise<void> {
  return new Promise((resolve) => {
    if (!idbAvailable()) return resolve();
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
}
