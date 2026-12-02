// Test mode (?test) seed: a few cards spread over the lines and a live streak. Loaded only in test mode (store.js).
import { schedule } from './srs.js';
import { today } from './util.js';

const t = today();
// b: boxes on [gr2ru, ru2gr, listen]; everything is due today except gr2ru past box 0
const mk = (id, gr, ru, tr, forms, ex, exRu, emoji, b, extra = {}) => ({ id, gr, ru, tr, forms, ex, exRu, emoji, introduced: t - 9,
  gr2ru: { box: b[0], due: t + (b[0] ? 2 : 0) }, ru2gr: { box: b[1], due: t }, listen: { box: b[2], due: t }, ...extra });

export const cards = [
  mk('a1', 'η θάλασσα', 'море', 'и ТХА-ла-са', 'мн.: οι θάλασσες', 'Η θάλασσα είναι ζεστή σήμερα.', 'Море сегодня тёплое.', '🌊', [3, 2, 1]),
  mk('a2', 'ευχαριστώ', 'спасибо', 'эф-ха-ри-СТО', 'аор.: ευχαρίστησα · буд.: θα ευχαριστήσω', 'Ευχαριστώ πολύ για τη βοήθεια.', 'Большое спасибо за помощь.', '🙏', [6, 5, 4]),
  mk('a3', 'το σπίτι', 'дом', 'то СПИ-ти', 'мн.: τα σπίτια', 'Το σπίτι μου είναι κοντά.', 'Мой дом рядом.', '🏠', [1, 0, 0]),
  mk('a4', 'ο φούρνος', 'пекарня, печь', 'о ФУР-нос', 'мн.: οι φούρνοι', 'Πάω στον φούρνο για ψωμί.', 'Иду в пекарню за хлебом.', '🥖', [2, 2, 1]),
  mk('a5', 'καλός', 'хороший', 'ка-ЛОС', 'καλός, καλή, καλό', 'Είναι πολύ καλός φίλος.', 'Он очень хороший друг.', '👍', [0, 0, 0]),
  { id: 'a6', gr: 'καλημέρα', ru: 'доброе утро', tr: 'ка-ли-МЭ-ра', forms: '', ex: 'Καλημέρα, τι κάνεις;', exRu: 'Доброе утро, как дела?', emoji: '☀️', added: Date.now(), ...schedule(t) } // new, not started
];
export const stats = { last: t - 1, streak: 5, best: 9, freezes: 1, days: Object.fromEntries([1, 2, 3, 4, 5].map(i => [t - i, 4])) };
