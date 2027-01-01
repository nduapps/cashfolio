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
      // a full phone can close the storage; it is opened again on the next use, so saving works once there is space
      r.onsuccess = () => { r.result.onclose = () => { dbp = null; }; res(r.result); };
      r.onerror = () => { dbp = null; rej(r.error); };
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    try { return await run(await open(), store, mode, fn); }
    catch (e) { if (!e || e.name !== 'InvalidStateError') throw e; dbp = null; return run(await open(), store, mode, fn); } // the storage had been closed: once more with a new connection
  }
  function run(d, store, mode, fn) {
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      // all or nothing: if any part cannot be stored, none of it is
      let out;
      try { out = fn(...[].concat(store).map(n => t.objectStore(n))); } catch (e) { try { t.abort(); } catch (x) { } rej(e); return; }
      t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  return {
    all: () => tx('items', 'readonly', s => s.getAll()),
    get: id => tx('items', 'readonly', s => s.get(id)),
    // files: receipt photos kept or dropped together with the records, { id: data or null }
    putMany: (list, files) => tx(['items', 'files'], 'readwrite', (s, f) => { list.forEach(o => s.put(o)); for (const k in files || {}) { if (files[k]) f.put(files[k], k); else f.delete(k); } }),
    delMany: (ids, files) => tx(['items', 'files'], 'readwrite', (s, f) => { ids.forEach(id => s.delete(id)); (files || []).forEach(k => f.delete(k)); }),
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
