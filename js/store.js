// Firebase: the only module that imports the SDK. Others get auth helpers re-exported from here.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged as onAuth, signOut as out } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, collection, doc, getDoc as fsGetDoc, getDocs as fsGetDocs, setDoc as fsSetDoc, deleteDoc as fsDeleteDoc, deleteField } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { getMessaging, getToken, isSupported } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js';
import { state } from './state.js';
import { today, TEST } from './util.js';
import { nextStats, alive, withListen, CHECK } from './srs.js';

export { GoogleAuthProvider, signInWithPopup, isSupported };

// Public web config, not a secret: access is enforced by Firestore rules (users/{uid}/** is owner-only).
const fb = initializeApp({
  apiKey: 'AIzaSyBM-nKxH-5GoYd5lUyDxwhDLOlh0Ea532A',
  authDomain: 'gen-lang-client-0926920334.firebaseapp.com',
  projectId: 'gen-lang-client-0926920334',
  messagingSenderId: '665443389022', // required by push (Firebase Cloud Messaging)
  appId: '1:665443389022:web:1b6839b28521d9cefeeecf'
});
export const auth = TEST ? { currentUser: { uid: 'test', displayName: 'Тестовый режим', email: 'test', photoURL: null } } : getAuth(fb);
export const onAuthStateChanged = TEST ? (a, cb) => cb(a.currentUser) : onAuth;
export const signOut = TEST ? () => { location.href = location.pathname; } : out; // leaving test mode = the real app (its login if signed out)

// Test mode: Firestore swapped for a Map of doc path → data, seeded from mock.js; gone on reload. Refs are still real
// (doc()/collection() need no network), so every function below runs unchanged on it.
const mem = new Map();
if (TEST) {
  const m = await import('./mock.js');
  m.cards.forEach(c => mem.set(`users/test/cards/${c.id}`, c));
  mem.set('users/test/meta/stats', m.stats);
}
const snap = p => ({ data: () => mem.has(p) ? structuredClone(mem.get(p)) : undefined });
const getDoc = TEST ? async r => snap(r.path) : fsGetDoc;
const getDocs = TEST ? async c => ({ docs: [...mem.keys()].filter(p => p.startsWith(c.path + '/') && !p.slice(c.path.length + 1).includes('/')).map(snap) }) : fsGetDocs;
const setDoc = TEST ? async (r, v, o) => { mem.set(r.path, structuredClone(o?.merge ? { ...mem.get(r.path), ...v } : v)); } : fsSetDoc;
const deleteDoc = TEST ? async r => { mem.delete(r.path); } : fsDeleteDoc;
const fs = initializeFirestore(fb, { localCache: persistentLocalCache(), ignoreUndefinedProperties: true });

// --- storage: Firestore users/{uid}/cards, cached on device so review works offline.
// Writes are not awaited: they land in the local cache at once and sync when online.
const cardsRef = () => collection(fs, 'users', auth.currentUser.uid, 'cards');
export const loadAll = async () => (await getDocs(cardsRef())).docs.map(d => d.data()).map(withListen);
export const save = c => setDoc(doc(cardsRef(), c.id), c).catch(e => alert('Не сохранилось: ' + e.message));
export const remove = id => deleteDoc(doc(cardsRef(), id));
navigator.storage?.persist?.();

// --- streak, reminders & answer-check prefs: users/{uid}/meta/{stats,push,prefs}. Reminders are sent by .github/workflows/remind.yml
const VAPID = 'BPeo583swFMcfOAu3KAgjPdnX5xCs5ZiNtI6qKrCzf9oWztiFTHpE9z3_1zVi58MDE0jnWBcUQb2OAkAF-QFlC4'; // public half
const metaRef = n => doc(fs, 'users', auth.currentUser.uid, 'meta', n);
export const savePush = () => setDoc(metaRef('push'), state.push);
export const savePrefs = () => auth.currentUser && setDoc(metaRef('prefs'), state.prefs, { merge: true }).catch(() => {}); // not awaited: offline it waits for the network; merge: a device that booted offline (prefs {}) doesn't wipe the rest
export const prefs = () => ({ ...CHECK, tr: 'cyr', ...state.prefs }); // effective answer-check rules + transcription (ui.js TR)
export async function loadMeta() {
  [state.stats, state.push, state.prefs] = await Promise.all(['stats', 'push', 'prefs'].map(n => getDoc(metaRef(n)).then(d => d.data() ?? {}).catch(() => ({}))));
  if (state.push.token && globalThis.Notification?.permission === 'granted') pushToken().then(t => { // tokens rotate: keep ours current
    if (t !== state.push.token) { state.push.token = t; savePush(); }
  }).catch(() => {});
}
const saveStats = () => auth.currentUser && setDoc(metaRef('stats'), state.stats).catch(() => {}); // no user: signed out mid-way (or the dev harness)
export const refreshStats = () => getDoc(metaRef('stats')).then(d => { state.stats = d.data() ?? {}; });
export function bumpStreak() {
  const t = today(), first = !(state.stats.last >= t), s = nextStats(state.stats, t);
  if (s === state.stats) return; // today already marked: no write
  state.stats = s;
  if (!first) return saveStats();
  // first grade of the day: another device may have practised (or spent freezes) since boot, so build the write on the stored doc
  if (auth.currentUser) refreshStats().catch(() => {}).then(() => { state.stats = nextStats(state.stats, t); saveStats(); });
}
export function markSeen() { state.stats = { ...state.stats, seen: today() }; saveStats(); } // home showed today's news
export const streakNow = () => alive(state.stats, today()) ? state.stats.streak : 0;
export const pushToken = async () => getToken(getMessaging(fb), { vapidKey: VAPID, serviceWorkerRegistration: await navigator.serviceWorker.ready });

// One-time move of cards from the pre-Firebase on-device IndexedDB; the old copy is kept untouched.
function oldCards() {
  return new Promise(res => {
    const r = indexedDB.open('greek');
    r.onupgradeneeded = () => r.transaction.abort(); // no old db: don't create one
    r.onerror = () => res([]);
    r.onsuccess = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('cards')) return res([]);
      const g = db.transaction('cards').objectStore('cards').getAll();
      g.onsuccess = () => res(g.result);
      g.onerror = () => res([]);
    };
  });
}
export async function migrate() {
  if (TEST || localStorage.getItem('migrated')) return;
  const old = await oldCards();
  old.forEach(save);
  localStorage.setItem('migrated', '1');
  return old.length;
}

// API keys live in one shared doc: readable by the email allowlist in Firestore rules, writable by the owner only.
// Others get a permission error here and simply type their own keys. Mirrored to localStorage for sync access.
// ownKeys: set while keys saved on this device aren't on the server (non-owner, or not synced yet), so loadKeys keeps them.
const keysRef = () => doc(fs, 'shared', 'keys');
const KEYS = ['key', 'tts', 'okey', 'ai']; // Gemini, TTS, OpenAI key, which of the two makes cards
// merge: fields this code doesn't know survive; a field emptied in the form is removed (else loadKeys would bring it back)
export const saveKeys = () => setDoc(keysRef(), Object.fromEntries(KEYS.map(n => [n, localStorage.getItem(n) || deleteField()])), { merge: true })
  .then(() => (localStorage.removeItem('ownKeys'), true), () => false); // resolves true once the server has them
export async function loadKeys() {
  if (TEST) return; // keys typed in test mode stay in this device's localStorage, as for a non-owner
  let d;
  try { d = await getDoc(keysRef()); } catch { return; } // offline or not on the allowlist: keep what's here
  const k = d.data();
  if (!k) { if (localStorage.getItem('key') || localStorage.getItem('okey')) saveKeys(); return; } // no doc yet: the first device with a key uploads it (not awaited: boot waits on us)
  if (localStorage.getItem('ownKeys')) return;
  for (const n of KEYS) if (k[n] != null) localStorage.setItem(n, k[n]);
}
