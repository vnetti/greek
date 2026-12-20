import { $, esc, plural, TEST } from '../util.js';
import { state } from '../state.js';
import { auth, signOut, save, loadAll, saveKeys, savePush, savePrefs, prefs, pushToken, isSupported, streakNow } from '../store.js';
import { key, ai, AI } from '../api.js';
import { app, icon, back, avatar, sign, TR } from '../ui.js';
import { home } from './home.js';
import { stats, knownCount } from './stats.js';
import { list } from './dictionary.js';
import { streak } from './streak.js';

// Colour theme is a per-device preference; light/dark still follows the system (Ночь is always dark).
const THEMES = [['graphite', 'Графит', '#ECEEF1', '#1C1F24', '#FFF'], ['aegean', 'Эгейский', '#D9E5F2', '#0E4C92', '#FFF'],
  ['olive', 'Олива', '#E2E6DC', '#3D5A2C', '#FFF'], ['night', 'Ночь', '#0F1217', '#F2C230', '#0F1217']]; // ground, primary, on-primary
export const syncThemeColor = () => { $('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor; };
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', syncThemeColor);
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  if (!TEST) try { localStorage.setItem('theme', t); } catch {} // test mode: this session only, the real app keeps its theme
  syncThemeColor();
}

// Account = everything about you: stats, settings, your data, sign-out. Theme and answer checking apply at once;
// reminders and keys are forms whose «Сохранить» wakes up only after a change and sends it to the server.
export function account(msg = '', at = '') { // at: the section the message belongs under ('rem' | 'keys' | 'data')
  const u = auth.currentUser, cur = document.documentElement.dataset.theme, on = !!state.push.token;
  const nw = state.cards.length, nk = knownCount(), ns = streakNow(), word = (n, ...f) => plural(n, ...f).replace(/^\d+ /, '');
  const note = s => msg && at === s ? `<div class="msg" role="status">${esc(msg)}</div>` : '';
  const chk = prefs(), modes = v => [['ignore', 'Не проверять'], ['warn', 'Предупреждать'], ['strict', 'Считать ошибкой']]
    .map(([id, name]) => `<option value="${id}"${id === v ? ' selected' : ''}>${name}</option>`).join('');
  const hours = Array.from({ length: 24 }, (_, h) => `<option value="${h}"${h === (state.push.hour ?? 9) ? ' selected' : ''}>${h}:00</option>`).join('');
  app.innerHTML = `<div class="top">${back()}<h2>Аккаунт</h2></div>
    <section class="block pass"><div class="me">${avatar(u)}<div class="who">${esc(u?.displayName || 'Аккаунт')}<small>${esc(u?.email)}</small></div></div>
      <div class="fare"><button type="button" id="wds"><b class="num">${nw}</b>${word(nw, 'слово', 'слова', 'слов')}</button>
        <button type="button" id="sts2"><b class="num">${nk}</b>выучено</button>
        <button type="button" id="stk"><b class="num">${ns}</b>${word(ns, 'день', 'дня', 'дней')} подряд</button></div></section>
    <nav class="block menu"><button class="mi" id="sts">Статистика<span class="v">${icon('chev')}</span></button></nav>
    <form class="block form set" id="rem">${sign('bell', 'Напоминания')}
      <label class="sw-row">Напоминать каждый день<input type="checkbox" role="switch" name="on"${on ? ' checked' : ''}></label>
      <label>Во сколько<select name="hour"${on ? '' : ' disabled'}>${hours}</select></label>
      <p class="small mut">Пришлём, только если ты ещё не повторял и есть что повторять. На iPhone — в приложении с экрана «Домой».</p>
      <button class="sec" disabled>Сохранить</button></form>${note('rem')}
    <section class="block">${sign('contrast', 'Тема')}
      <div class="themes">${THEMES.map(([id, name, g, p, o]) => `<button class="sw" data-t="${id}" aria-pressed="${id === cur}">
        <span class="dot" aria-hidden="true" style="--g:${g};--p:${p};--o:${o}">${name[0]}</span>${name}</button>`).join('')}</div>
      <p class="small mut" style="margin:12px 0 0">Светлая или тёмная — как в настройках телефона. «Ночь» всегда тёмная.</p></section>
    <section class="block form set" id="trs">${sign('speaker', 'Транскрипция')}
      <label>На карточке<select name="tr">${TR.map(([id, name]) => `<option value="${id}"${id === chk.tr ? ' selected' : ''}>${name}</option>`).join('')}</select></label>
      <p class="small mut">Считается по правилам из греческого написания. Кириллицу отдельного слова можно поправить в словаре → «Изменить». IPA — международный фонетический алфавит, ELOT 743 — латиница как в греческих паспортах.</p></section>
    <section class="block form set" id="chk">${sign('spell', 'Проверка ответов')}
      <label>Ударение<select name="accent">${modes(chk.accent)}</select></label>
      <label>Артикль<select name="article">${modes(chk.article)}</select></label>
      <label class="sw-row"${chk.article === 'ignore' ? ' hidden' : ''}>Артикль можно не писать<input type="checkbox" role="switch" name="omit"${chk.omit ? ' checked' : ''}></label>
      <p class="small mut">Предупреждение — штамп, но ответ засчитан. Ошибка — можно нажать «Засчитать».</p></section>
    <form class="block form set" id="keys">${sign('key', 'Ключи API')}
      <label>Карточки делает<select name="ai">${Object.entries(AI).map(([id, [name]]) => `<option value="${id}"${id === ai() ? ' selected' : ''}>${name}</option>`).join('')}</select></label>
      <label data-ai="gemini">Ключ Gemini<input name="key" class="secret" value="${esc(key('key'))}" autocomplete="off" spellcheck="false" placeholder="aistudio.google.com/apikey"></label>
      <label data-ai="openai">Ключ OpenAI<input name="okey" class="secret" value="${esc(key('okey'))}" autocomplete="off" spellcheck="false" placeholder="platform.openai.com/api-keys"></label>
      <label>Google Text-to-Speech — озвучка<input name="tts" class="secret" value="${esc(key('tts'))}" autocomplete="off" spellcheck="false" placeholder="пусто — голос iOS"></label>
      <p class="small mut">Gemini — бесплатно на aistudio.google.com/apikey. OpenAI — platform.openai.com/api-keys, работает только с пополненным балансом. Озвучка — отдельный ключ Google Cloud с Text-to-Speech API, нужен и с OpenAI; без него говорит голос iOS.</p>
      <button class="sec" disabled>Сохранить</button></form>${note('keys')}
    <nav class="block menu data">${sign('archive', 'Данные')}
      <button class="mi" id="exp">Экспорт словаря<span class="v">${icon('chev')}</span></button>
      <button class="mi" id="imp">Импорт из файла<span class="v">${icon('chev')}</span></button>
    </nav>${note('data')}
    <button class="bad" id="out" style="margin-top:12px">Выйти</button>
    <input type="file" id="file" accept=".json,application/json" hidden>`;
  $('#x').onclick = () => home();
  $('#sts').onclick = $('#sts2').onclick = () => stats();
  $('#wds').onclick = () => list(account); $('#stk').onclick = () => streak(account);
  document.querySelectorAll('form.set').forEach(f => { f.oninput = () => { f.querySelector('button.sec').disabled = false; }; });
  $('#rem').elements.on.onchange = e => { $('#rem').elements.hour.disabled = !e.target.checked; };
  $('#rem').onsubmit = e => { e.preventDefault(); saveReminders(e.target.elements.on.checked, +e.target.elements.hour.value); };
  // a section, not a form.set: applies at once like the theme, no «Сохранить»
  $('#chk').onchange = $('#trs').onchange = ({ target: t }) => {
    state.prefs = { ...state.prefs, [t.name]: t.type === 'checkbox' ? t.checked : t.value }; savePrefs();
    $('#chk [name=omit]').parentElement.hidden = prefs().article === 'ignore';
  };
  document.querySelectorAll('#keys input').forEach(peekable);
  // only the chosen service's key field shows; the other keeps its key for switching back
  const pick = () => document.querySelectorAll('#keys [data-ai]').forEach(l => { l.hidden = l.dataset.ai !== $('#keys').elements.ai.value; });
  $('#keys').elements.ai.onchange = pick; pick();
  $('#keys').onsubmit = e => {
    e.preventDefault();
    const f = e.target.elements, p = f.ai.value, [name, n] = AI[p];
    // an empty card key would wipe the shared one for everyone
    if (!f[n].value.trim()) return account(`Ключ ${name} не может быть пустым`, 'keys');
    if (TEST) return account('В тестовом режиме ключи не сохраняются: они общие с настоящим приложением на этом устройстве', 'keys');
    for (const x of ['key', 'okey', 'tts']) localStorage.setItem(x, f[x].value.trim());
    localStorage.setItem('ai', p); localStorage.setItem('ownKeys', '1');
    account('Ключи сохранены', 'keys');
    // not awaited: offline the write waits for the network; a rejection means we aren't the owner
    saveKeys().then(ok => { if (!ok && $('#keys')) account('Ключи сохранены только на этом устройстве', 'keys'); });
  };
  document.querySelectorAll('.sw').forEach(b => b.onclick = () => {
    setTheme(b.dataset.t);
    document.querySelectorAll('.sw').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  $('#exp').onclick = () => exportAll();
  $('#imp').onclick = () => $('#file').click();
  $('#file').onchange = e => e.target.files[0] && importAll(e.target.files[0]);
  $('#out').onclick = () => {
    if (!confirm('Выйти из аккаунта?')) return;
    // keys came from this account: don't leave them for whoever signs in next (test mode leaves the real ones be)
    if (!TEST) ['key', 'okey', 'ai', 'tts', 'ownKeys'].forEach(n => localStorage.removeItem(n));
    state.cards = []; state.stats = {}; state.push = {}; state.prefs = {}; state.draft = state.search = ''; state.news = null;
    signOut(auth); // onAuthStateChanged then shows the login screen
  };
}

// a key field: dots until the eye in it is pressed
function peekable(el) {
  const w = document.createElement('span'), b = document.createElement('button');
  w.className = 'clr on peek'; b.type = 'button';
  const set = show => { el.classList.toggle('secret', !show); b.innerHTML = icon(show ? 'eyeOff' : 'eye'); b.setAttribute('aria-label', show ? 'Скрыть ключ' : 'Показать ключ'); };
  el.replaceWith(w); w.append(el, b); set(false);
  b.onpointerdown = e => e.preventDefault();
  b.onclick = () => set(el.classList.contains('secret'));
}

async function saveReminders(on, hour) {
  if (!on) { state.push = { hour }; savePush().catch(() => {}); return account('Напоминания выключены', 'rem'); } // not awaited: offline it would hang
  // iOS exposes web push only to the app opened from the home screen (iOS 16.4+)
  if (!('Notification' in window) || !('PushManager' in window)) return account('Напоминания работают в приложении с экрана «Домой» (iOS 16.4+)', 'rem');
  if (await Notification.requestPermission() !== 'granted') return account('Уведомления запрещены — разреши их в настройках iOS для Λέξεις', 'rem');
  try {
    if (!(await isSupported())) throw new Error('браузер не поддерживает push');
    state.push = { token: await pushToken(), hour, tz: new Date().getTimezoneOffset() };
    await savePush();
    account(`Напомним в ${hour}:00, если к этому времени ещё не повторишь`, 'rem');
  } catch (e) { account('Не получилось включить напоминания: ' + e.message, 'rem'); }
}

async function exportAll() {
  const file = new File([JSON.stringify(state.cards)], `greek-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  // share sheet only on touch devices; a computer just downloads the file (Safari on a Mac would offer sharing too)
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (e) {
      if (e.name === 'AbortError') return; // closed the share sheet
      account('Не получилось поделиться (' + e.message + '), пробую скачать файл', 'data');
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function importAll(file) {
  try {
    const list = JSON.parse(await file.text());
    if (!Array.isArray(list) || !list.every(c => c.id && c.gr && c.gr2ru && c.ru2gr)) throw new Error('не тот файл');
    list.forEach(save);
    state.cards = await loadAll();
    account('Импортировано: ' + list.length, 'data');
  } catch (e) { account('Ошибка импорта: ' + e.message, 'data'); }
}
