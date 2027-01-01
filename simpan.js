// Kabar disimpan di HP ini saja. Dipakai halaman dan sw.js.
const buka = () => new Promise((ya, tidak) => { const r = indexedDB.open('gambaran-besar', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kabar', { keyPath: 'id' }); r.result.createObjectStore('atur') }; r.onsuccess = () => ya(r.result); r.onerror = () => tidak(r.error) });
const jalan = async (toko, mode, f) => { const d = await buka(); try { return await new Promise((ya, tidak) => { const t = d.transaction(toko, mode), r = f(t.objectStore(toko)); t.oncomplete = () => ya(r?.result); t.onerror = t.onabort = () => tidak(t.error) }) } finally { d.close() } };
self.Simpan = {
  kabar: async () => (await jalan('kabar', 'readonly', s => s.getAll())).sort((a, b) => a.id < b.id ? 1 : -1),
  tambah: async k => { await jalan('kabar', 'readwrite', s => s.put(k)); const L = await self.Simpan.kabar(); for (const x of L.slice(60)) await jalan('kabar', 'readwrite', s => s.delete(x.id)) },
  ambil: k => jalan('atur', 'readonly', s => s.get(k)), atur: (k, v) => jalan('atur', 'readwrite', s => s.put(v, k))
};
