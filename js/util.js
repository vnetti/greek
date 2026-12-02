// Tiny helpers. Nothing here touches the DOM at import time, so scripts/remind.mjs can import plural from node.
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
export const plural = (n, one, few, many) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? one
  : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
export const sec = t0 => ((performance.now() - t0) / 1000).toFixed(1) + ' с';
// Words with non-Greek letters in the Greek fields of a card, each with the letters named, since a Latin «o» looks just like «ο»:
// «gr: o (латинская «o»); ex: …», or '' when clean. Whole Cyrillic words with a dot in forms are the labels the prompt asks for
// («мн.:», «аор.:», «буд.:»); a Cyrillic letter at the end of a Greek word before a period is still caught.
const FOREIGN = /[^\P{L}\p{Script=Greek}]/gu;
const script = ch => /\p{Script=Latin}/u.test(ch) ? 'латинская' : /\p{Script=Cyrillic}/u.test(ch) ? 'кириллическая' : 'чужая';
export const foreignIn = c => ['gr', 'ex', 'forms'].map(f => {
  const s = String(c?.[f] ?? ''), words = (f === 'forms' ? s.replace(/(?<!\p{L})\p{Script=Cyrillic}+\./gu, '') : s).match(/\S*[^\P{L}\p{Script=Greek}]\S*/gu);
  return words && `${f}: ${words.map(w => `${w} (${[...new Set(w.match(FOREIGN))].map(ch => `${script(ch)} «${ch}»`).join(', ')})`).join(', ')}`;
}).filter(Boolean).join('; ');
// Test mode (open the app with ?test): a fake signed-in user and mock cards in memory, no Firebase reads or writes (store.js)
export const TEST = ['', '1'].includes(new URLSearchParams(globalThis.location?.search).get('test')); // ?test or ?test=1
