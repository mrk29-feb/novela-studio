/* NOVELA STUDIO — penyimpanan lokal (IndexedDB, cadangan localStorage) */
(function (root) {
  'use strict';
  const NAMA_DB = 'novela_studio_bylia';
  const Store = { db: null, mode: 'idb' };

  Store.buka = () => new Promise((resolve) => {
    try {
      const req = indexedDB.open(NAMA_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('proyek')) db.createObjectStore('proyek', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('setelan')) db.createObjectStore('setelan');
      };
      req.onsuccess = () => { Store.db = req.result; Store.mode = 'idb'; resolve(Store); };
      req.onerror = () => { Store.mode = 'ls'; resolve(Store); };
    } catch (e) { Store.mode = 'ls'; resolve(Store); }
  });

  const tx = (nama, mode, fn) => new Promise((resolve, reject) => {
    const t = Store.db.transaction(nama, mode); const s = t.objectStore(nama); const r = fn(s);
    t.oncomplete = () => resolve(r && r.result !== undefined ? r.result : undefined);
    t.onerror = () => reject(t.error); t.onabort = () => reject(t.error);
  });

  Store.semuaProyek = async () => {
    if (Store.mode === 'ls') return Object.keys(localStorage).filter((k) => k.startsWith('nv_proyek_')).map((k) => JSON.parse(localStorage.getItem(k)));
    return new Promise((resolve, reject) => { const r = Store.db.transaction('proyek').objectStore('proyek').getAll(); r.onsuccess = () => resolve(r.result || []); r.onerror = () => reject(r.error); });
  };
  Store.simpanProyek = async (p) => {
    p.diubah = new Date().toISOString();
    if (Store.mode === 'ls') { localStorage.setItem('nv_proyek_' + p.id, JSON.stringify(p)); return; }
    await tx('proyek', 'readwrite', (s) => s.put(JSON.parse(JSON.stringify(p))));
  };
  Store.hapusProyek = async (id) => {
    if (Store.mode === 'ls') { localStorage.removeItem('nv_proyek_' + id); return; }
    await tx('proyek', 'readwrite', (s) => s.delete(id));
  };
  Store.ambil = async (k, bawaan) => {
    if (Store.mode === 'ls') { const v = localStorage.getItem('nv_set_' + k); return v == null ? bawaan : JSON.parse(v); }
    return new Promise((resolve) => { const r = Store.db.transaction('setelan').objectStore('setelan').get(k); r.onsuccess = () => resolve(r.result === undefined ? bawaan : r.result); r.onerror = () => resolve(bawaan); });
  };
  Store.simpan = async (k, v) => {
    if (Store.mode === 'ls') { localStorage.setItem('nv_set_' + k, JSON.stringify(v)); return; }
    await tx('setelan', 'readwrite', (s) => s.put(JSON.parse(JSON.stringify(v)), k));
  };

  root.NVStore = Store;
})(window);
