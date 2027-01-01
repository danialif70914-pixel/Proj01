importScripts('simpan.js');
const KOTAK = 'gb-1', ISI = ['./', 'simpan.js', 'manifest.webmanifest', 'ikon-180.png', 'ikon-192.png'];
addEventListener('install', e => e.waitUntil(caches.open(KOTAK).then(c => c.addAll(ISI)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k !== KOTAK).map(k => caches.delete(k)))).then(() => clients.claim())));
// Halaman lengkap ada di isi.bin yang terkunci. Kuncinya masuk lewat notifikasi dan cuma disimpan di HP ini.
const AKAR = new URL('./', location.href).href, BUKU = AKAR + 'buku/', JENIS = { html: 'text/html', js: 'text/javascript', txt: 'text/plain' };
const CSP = "default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;font-src https://fonts.gstatic.com;img-src 'self' data: blob:;connect-src 'self';object-src 'none';base-uri 'none'";
let buku;
async function bukaIsi(baru) {
  if (buku && !baru) return buku;
  const c = await caches.open(KOTAK), lama = () => c.match('isi.bin'); let r = baru ? await fetch('isi.bin', { cache: 'no-cache' }).catch(() => null) : await lama();
  if (baru && r?.ok) await c.put('isi.bin', r.clone()); if (!r?.ok) r = await lama() ?? (baru ? null : await fetch('isi.bin')); if (!r?.ok) throw Error('isi.bin tidak ada');
  const b = new Uint8Array(await r.arrayBuffer()), k = await crypto.subtle.importKey('raw', Uint8Array.from(atob((await Simpan.ambil('kunci')).replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
  const z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12)); return buku = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json() }
const gagal = () => new Response('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gambaran Besar</title><body style="margin:0;padding:32px 20px;background:#0b1433;color:#f3f5ff;font:17px/1.55 system-ui"><h1 style="font-size:26px;margin:0">Datamu belum bisa dibuka</h1><p>Cek internetmu, lalu <a style="color:#f7e463" href="./">coba lagi</a>. Kalau tetap gagal, <a style="color:#f7e463" href="../?atur">salin kode baru</a> dan tempel ke chat Claude.</p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
async function halaman(e) { const f = decodeURIComponent(new URL(e.request.url).pathname.slice(new URL(BUKU).pathname.length)) || 'index.html';
  if (!await Simpan.ambil('kunci')) return Response.redirect(AKAR, 302);
  try { const t = (await bukaIsi(e.request.mode === 'navigate'))[f]; return t == null ? new Response('', { status: 404 }) : new Response(t, { headers: { 'Content-Type': (JENIS[f.split('.').pop()] || 'text/plain') + '; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': CSP, 'Referrer-Policy': 'no-referrer' } }) } catch (x) { console.error(x); return gagal() } }
addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; if (e.request.url.startsWith(BUKU)) return e.respondWith(halaman(e)); e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); e.waitUntil(caches.open(KOTAK).then(c => c.put(e.request, s))) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./')))) });
// iPhone mewajibkan tiap kiriman memunculkan notifikasi, jadi notifikasinya selalu muncul walau penyimpanan gagal.
async function terima(teks) {
  let k; try { k = JSON.parse(teks) } catch { } if (!k || typeof k !== 'object') k = { judul: 'Ada kabar baru', isi: 'Buka aplikasinya untuk membaca.', jenis: 'tes' };
  const poin = (Array.isArray(k.poin) ? k.poin : []).filter(p => p?.apa), badan = k.isi || poin.map(p => p.apa).join(' ') || k.arti || '';
  const catat = (async () => { await Simpan.atur('terhubung', true); if (k.buka) await Simpan.atur('buka', k.buka); if (k.kunci) { await Simpan.atur('kunci', k.kunci); delete k.kunci; buku = null } if (k.jenis !== 'tes') { await Simpan.tambah({ ...k, id: `${k.tanggal || new Date().toISOString().slice(0, 10)} ${k.jam || ''}`, baru: true }); await navigator.setAppBadge?.(1) } for (const c of await clients.matchAll({ type: 'window' })) c.postMessage('baru') })().catch(console.error);
  await registration.showNotification(k.judul || 'Ada kabar baru', { body: badan, icon: 'ikon-192.png', badge: 'ikon-192.png', tag: k.jenis === 'tes' ? 'tes' : `kabar-${k.tanggal || ''}`, lang: 'id' }); await catat }
addEventListener('push', e => e.waitUntil(terima(e.data?.text())));
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => { const ke = await Simpan.ambil('kunci').catch(() => 0) ? './buku/#harian' : './', [C] = await clients.matchAll({ type: 'window' }); if (C) { await C.focus().catch(() => { }); try { return await C.navigate(ke) } catch { } } return clients.openWindow(ke) })()) });
