// نفس طبقة التخزين الأصلية: IndexedDB مع نسخة احتياطية سابقة واحتياط localStorage
const DB_NAME = 'munazzim-db';
const KV = 'kv';
const LEGACY = 'organizer-1bacsef4-v1';

export type StoreStatus = {
  ok: boolean | null;
  t: number;
  err: string;
  persisted: boolean;
  degraded: boolean;
};

type Listener = (s: StoreStatus) => void;

let db: IDBDatabase | null = null;
const listeners: Listener[] = [];
export const status: StoreStatus = {
  ok: null,
  t: 0,
  err: '',
  persisted: false,
  degraded: false,
};

function emit() {
  listeners.slice().forEach((f) => {
    try {
      f(status);
    } catch {
      /* ignore */
    }
  });
}

export function onStatus(f: Listener) {
  listeners.push(f);
}

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no-idb'));
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains(KV)) d.createObjectStore(KV);
    };
    r.onsuccess = () => {
      db = r.result;
      db.onversionchange = () => {
        try {
          db?.close();
        } catch {
          /* ignore */
        }
      };
      res(db);
    };
    r.onerror = () => rej(r.error || new Error('open-error'));
    r.onblocked = () => rej(new Error('blocked'));
  });
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    if (!db) return rej(new Error('no-db'));
    const t = db.transaction(KV, mode);
    const req = fn(t.objectStore(KV));
    t.oncomplete = () => res(req.result as T);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('abort'));
  });
}

function get(k: string) {
  return tx<unknown>('readonly', (s) => s.get(k));
}

function putMany(o: Record<string, unknown>) {
  return tx('readwrite', (s) => {
    let last: IDBRequest | undefined;
    Object.keys(o).forEach((k) => {
      last = s.put(o[k], k);
    });
    return last!;
  });
}

function valid(p: unknown): p is Record<string, unknown> {
  return !!p && typeof p === 'object' && 'pr' in p && 'done' in p;
}

let q: Promise<unknown> = Promise.resolve(true);
let saveCount = 0;
let prevSnap: unknown = null;

export async function boot(): Promise<Record<string, unknown> | null> {
  try {
    const s = (await open()) ? await get('state') : null;
    if (valid(s)) return s;
    const p = await get('prev');
    if (valid(p)) {
      status.err = 'restored-from-prev';
      return p;
    }
    try {
      const sv = localStorage.getItem(LEGACY);
      if (sv) {
        const l = JSON.parse(sv);
        if (valid(l)) return l;
      }
    } catch {
      /* ignore */
    }
    return null;
  } catch (e) {
    status.degraded = true;
    status.err = String((e as Error)?.message || e);
    try {
      const sv = localStorage.getItem(LEGACY);
      if (sv) {
        const l = JSON.parse(sv);
        if (valid(l)) return l;
      }
    } catch {
      /* ignore */
    }
    return null;
  }
}

export function persist(s: unknown): Promise<boolean> {
  let snap: unknown;
  try {
    snap = JSON.parse(JSON.stringify(s));
  } catch {
    return q as Promise<boolean>;
  }
  if (status.degraded) {
    try {
      localStorage.setItem(LEGACY, JSON.stringify(snap));
      status.ok = true;
      status.t = Date.now();
      status.err = '';
      emit();
    } catch (e) {
      status.ok = false;
      status.err = String((e as Error)?.name || e);
      emit();
    }
    return q as Promise<boolean>;
  }
  saveCount++;
  const rec: Record<string, unknown> = { state: snap };
  if (prevSnap && saveCount % 20 === 1) rec.prev = prevSnap;
  prevSnap = snap;
  q = q
    .then(() => putMany(rec))
    .then(() => {
      status.ok = true;
      status.t = Date.now();
      status.err = '';
      emit();
      return true;
    })
    .catch((e) => {
      status.ok = false;
      status.err = String((e as Error)?.name || e);
      emit();
      return false;
    });
  return q as Promise<boolean>;
}

export function flush(): Promise<boolean> {
  return (q as Promise<unknown>).then((v) => v !== false) as Promise<boolean>;
}

export function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist) {
      navigator.storage
        .persist()
        .then((v) => {
          status.persisted = !!v;
          emit();
        })
        .catch(() => {});
    }
  } catch {
    /* ignore */
  }
}
