// Your catch photos: one for every kind of fish, of the biggest one you caught.
// They are too big for the normal save, so they live in the browser's own little database on this device.
import { S } from './state.js';

const who = () => { const f = window.Family && window.Family.player && window.Family.player(); return (f && f.key) || 'me'; };
let db = null;
const open = () => db || (db = new Promise((ok, no) => { const r = indexedDB.open('candy-cast-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; }));
async function ask(mode, job) {
  const d = await open(); return new Promise((ok, no) => { const t = d.transaction('photos', mode), q = job(t.objectStore('photos')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
}
// photo: { blob, size (inches), spot, when }. The answer is null if there isn't one (or this browser can't keep them).
export async function getPhoto(id) { try { return (await ask('readonly', (s) => s.get(who() + '/' + id))) || null; } catch (e) { return null; } }
export async function keepPhoto(id, blob, size) {
  try { const key = who() + '/' + id, spot = S.spot, old = await getPhoto(id); if (!blob || (old && old.size > size)) return; await ask('readwrite', (s) => s.put({ blob, size, spot, when: Date.now() }, key)); } catch (e) { /* no room for photos: the fish still counts */ }
}
