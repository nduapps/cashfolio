/* Storage on the phone (IndexedDB). Works with no internet. */
window.DB = (() => {
  const NAME = 'cashlog', VER = 2;
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('items')) d.createObjectStore('items', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const out = fn(t.objectStore(store));
      t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  return {
    all: () => tx('items', 'readonly', s => s.getAll()),
    putMany: list => tx('items', 'readwrite', s => { list.forEach(o => s.put(o)); }),
    delMany: ids => tx('items', 'readwrite', s => { ids.forEach(id => s.delete(id)); }),
    clear: () => tx('items', 'readwrite', s => { s.clear(); }),
    getMeta: k => tx('meta', 'readonly', s => s.get(k)),
    setMeta: (k, v) => tx('meta', 'readwrite', s => { s.put(v, k); }),
    clearMeta: () => tx('meta', 'readwrite', s => { s.clear(); }),
    getFile: k => tx('files', 'readonly', s => s.get(k)),
    putFile: (k, v) => tx('files', 'readwrite', s => { s.put(v, k); }),
    delFile: k => tx('files', 'readwrite', s => { s.delete(k); }),
    clearFiles: () => tx('files', 'readwrite', s => { s.clear(); })
  };
})();
