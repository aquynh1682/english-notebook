// Kho key-value nhỏ trên IndexedDB. Tiến độ, nét bút và bản thu đều nằm trên máy.
const open = new Promise((res, rej) => {
  const r = indexedDB.open('vo-tieng-anh', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}).catch(() => null);
// Trình duyệt chặn lưu trữ thì giữ tạm trong bộ nhớ, app sẽ báo cho người học.
const mem = new Map(); let temp = false;
export const temporary = () => temp;
const memStore = { get: k => ({ result: mem.get(k) }), put: (v, k) => ({ result: mem.set(k, v) && k }), delete: k => ({ result: mem.delete(k) }), getAllKeys: () => ({ result: [...mem.keys()] }) };
async function run(mode, fn) {
  const db = await open;
  if (!db) { temp = true; return fn(memStore).result; }
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', mode), q = fn(tx.objectStore('kv'));
    tx.oncomplete = () => res(q.result); tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
export const get = k => run('readonly', s => s.get(k));
export const set = (k, v) => run('readwrite', s => s.put(v, k));
export const del = k => run('readwrite', s => s.delete(k));
export const keys = () => run('readonly', s => s.getAllKeys());
