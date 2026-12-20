// Users & activity dashboard: aggregates only (no emails/uids), written as a standalone HTML page to stdout.
//   npm install --no-save firebase-admin@12.7.0
//   FIREBASE_SA="$(security find-generic-password -s lexeis-firebase-sa -w | base64 -d)" node scripts/dashboard.mjs > /tmp/lexeis.html
// Activity = days the user graded at least one card: stats.days (js/srs.js nextStats); docs from before it only have stats.last.
import { alive, dayOf } from '../js/srs.js';
import { today } from '../js/util.js';

const DAYS = 60;

// stats doc → what summarize needs; Firestore map keys are strings
export function practice(stats) {
  const days = new Set(Object.keys(stats.days ?? {}).map(Number));
  if (stats.last != null) days.add(stats.last);
  return { days, last: stats.last ?? null, stats, streak: stats.streak ?? 0 };
}

export function summarize(users, t) {
  const since = n => users.filter(u => u.last != null && u.last > t - n).length;
  const series = (pick) => Array.from({ length: DAYS }, (_, i) => {
    const d = t - DAYS + 1 + i;
    return [d, users.filter(u => pick(u, d)).length];
  });
  const cards = users.map(u => u.cards).sort((a, b) => a - b);
  return {
    total: users.length,
    withCards: users.filter(u => u.cards).length,
    dau: since(1), wau: since(7), mau: since(30),
    push: users.filter(u => u.push).length,
    streaks: users.filter(u => u.streak > 0 && alive(u.stats, t)).length,
    medianCards: cards.length ? cards[cards.length >> 1] : 0,
    active: series((u, d) => u.days.has(d)),
    signups: series((u, d) => u.created === d),
  };
}

const bars = (title, rows) => {
  const max = Math.max(1, ...rows.map(r => r[1])), w = 10;
  return `<h2>${title}</h2><svg viewBox="0 0 ${rows.length * w} 110" preserveAspectRatio="none">${rows.map(([d, n], i) =>
    `<rect x="${i * w + 1}" y="${100 - n / max * 100}" width="${w - 2}" height="${n / max * 100}"><title>${new Date(d * 864e5).toISOString().slice(0, 10)}: ${n}</title></rect>`).join('')}
    <line x1="0" x2="${rows.length * w}" y1="100" y2="100"/></svg><p class="axis"><span>${DAYS} дн. назад</span><span>макс ${max}</span><span>сегодня</span></p>`;
};

export function render(s) {
  const tile = (n, l) => `<div class="tile"><b>${n}</b><span>${l}</span></div>`;
  return `<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>Λέξεις — юзеры</title>
<style>body{font:15px system-ui;max-width:760px;margin:2rem auto;padding:0 1rem;color:#222}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.75rem}
.tile{border:1px solid #ddd;border-radius:8px;padding:.75rem}.tile b{display:block;font-size:1.8rem}.tile span{color:#666;font-size:.85rem}
svg{width:100%;height:140px}rect{fill:#3a6ea5}line{stroke:#999}.axis{display:flex;justify-content:space-between;color:#888;font-size:.8rem;margin:0}
h2{font-size:1rem;margin-top:2rem}</style>
<h1>Λέξεις — юзеры и активность</h1><p style="color:#888">${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC</p>
<div class="tiles">${tile(s.total, 'всего аккаунтов')}${tile(s.withCards, 'с карточками')}${tile(s.dau, 'занимались сегодня')}
${tile(s.wau, 'за 7 дней')}${tile(s.mau, 'за 30 дней')}${tile(s.streaks, 'с живой серией')}${tile(s.push, 'включили пуши')}${tile(s.medianCards, 'медиана карточек')}</div>
${bars('Активные юзеры по дням (повторили хотя бы одну карточку)', s.active)}
${bars('Регистрации по дням', s.signups)}
<p style="color:#888;font-size:.8rem">Дни считаются по часам машины, где запущен скрипт; у юзеров в других часовых поясах граница дня сдвинута.</p></html>`;
}

async function main() {
  if (!process.env.FIREBASE_SA) throw new Error('set FIREBASE_SA (see the header)');
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const { getAuth } = await import('firebase-admin/auth');
  initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) });
  const db = getFirestore();
  const accounts = [];
  for (let page; (page = await getAuth().listUsers(1000, page?.pageToken)) && (accounts.push(...page.users), page.pageToken);) ;
  const users = await Promise.all(accounts.map(async a => {
    const ref = db.collection('users').doc(a.uid);
    const [stats, push, cards] = await Promise.all([
      ref.collection('meta').doc('stats').get().then(d => d.data() ?? {}),
      ref.collection('meta').doc('push').get().then(d => d.data() ?? {}),
      ref.collection('cards').count().get().then(q => q.data().count),
    ]);
    return { created: dayOf(Date.parse(a.metadata.creationTime)), ...practice(stats), push: !!push.token, cards };
  }));
  process.stdout.write(render(summarize(users, today())));
}

if (process.argv[1]?.endsWith('dashboard.mjs')) await main();
