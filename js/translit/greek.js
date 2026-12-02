// Greek spelling → pronunciation, by rule: Modern Greek reads regularly and the tonos marks the stress.
// cyr('η καλημέρα') → 'и ка-ли-МЭ-ра' (syllables, stressed one in CAPITALS), ipa('η καλημέρα') → 'i ka.liˈme.ra'.
// Pipeline per word: letters → phonemes (one char each, stress flag) → context rules → syllables → render.
// ponytail: whether ι before a vowel glides (παιδιά пэ-ДЬЯ) or keeps its syllable (αύριο А-ври-о) is up to the word, not the
// spelling: rule + HIATUS list below catch the common ones; for the rest the card's Cyrillic is fixed by hand in the dictionary.
// Sandhi between words (τον πατέρα → тон батЭра) isn't modelled.

const LETTER = { α: 'a', β: 'v', γ: 'ɣ', δ: 'ð', ε: 'e', ζ: 'z', η: 'i', θ: 'θ', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks',
  ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'i', φ: 'f', χ: 'x', ψ: 'ps', ω: 'o' };
const V = 'aeiou', FRONT = 'ei', VOICED = 'aeiouvɣʝðzmnɲlʎrbdgʣj';
const PAL = { k: 'c', x: 'ç', ɣ: 'ʝ', g: 'ɟ', l: 'ʎ', n: 'ɲ' }; // before e/i (k x ɣ g) or a glide (all five) → palatal, glide absorbed
// two-consonant onsets a Greek word can start with; longer ones are chains of these (στρ = στ + τρ). Glide j rides along.
const ONSET = new Set(('pr pl tr kr kl cr cl br bl dr gr gl fr fl vr vl θr θl ðr xr xl çr ɣr ɣl ʝr pt kt ft xt ks ps ' +
  'sp st sk sc sf sx sç sθ zm zv zɣ zʝ mn ɣn kn cn pn θn xn vð vɣ vʝ fθ xθ').split(' '));
// word stems (no accents, σ for ς) where unstressed ι/ει/οι before a vowel keeps its own syllable: learned words, months
const HIATUS = ['ιανουαρ', 'φεβρουαρ', 'μαρτι', 'απριλι', 'ιουνι', 'ιουλι', 'οικογενει', 'ενεργει', 'ασφαλει', 'λυκει',
  'πανεπιστημι', 'γυμνασι', 'εστιατορι', 'κριτηρι', 'ποιοτητ', 'διευθ', 'διαλειμ', 'διαφορ', 'διακοπ', 'δεξι', 'κυριακ',
  'βιολ', 'ραδιο', 'στουντιο'];
const onset = s => (s = s.replace(/j$/, '')).length < 2 || ONSET.has(s.slice(0, 2)) && onset(s.slice(1));

// one word (letters with tonos/dialytika) → [{ p, s }]: p one phoneme, s stressed
function phonemes(word) {
  const L = [];
  for (const ch of word.toLowerCase().normalize('NFD')) {
    if (ch === '́' && L.length) L.at(-1).acc = true;
    else if (ch === '̈' && L.length) L.at(-1).dia = true;
    else if (LETTER[ch]) L.push({ c: ch });
  }
  const out = [], push = (p, s = false) => [...p].forEach((q, i) => out.push({ p: q, s: s && !i }));
  for (let i = 0; i < L.length; i++) {
    const { c, acc } = L[i], n = L[i + 1], nc = n?.c, two = n && !acc && !n.dia, s = acc || (two && n.acc);
    if (two && 'αεο'.includes(c) && nc === 'ι' || two && c === 'υ' && nc === 'ι') { push(c === 'α' ? 'e' : 'i', s); i++; }
    else if (two && c === 'ο' && nc === 'υ') { push('u', s); i++; }
    else if (two && 'αεη'.includes(c) && nc === 'υ') { push(LETTER[c], s); push('F'); i++; } // F: v or f, decided below
    else if (c === 'μ' && nc === 'π' || c === 'ν' && nc === 'τ' || c === 'γ' && nc === 'κ') { push(i ? { μ: 'mb', ν: 'nd', γ: 'ŋg' }[c] : { μ: 'b', ν: 'd', γ: 'g' }[c]); i++; }
    else if (c === 'γ' && nc === 'γ') { push('ŋg'); i++; }
    else if (c === 'γ' && 'χξ'.includes(nc)) push('ŋ');
    else if (c === 'τ' && nc === 'σ') { push('ʦ'); i++; }
    else if (c === 'τ' && nc === 'ζ') { push('ʣ'); i++; }
    else push(LETTER[c], acc);
  }
  for (let i = 0; i < out.length; i++) { // αυ/ευ → v before a voiced sound, f otherwise; σ voices before a voiced consonant
    const o = out[i], n = out[i + 1]?.p;
    if (o.p === 'F') o.p = n && VOICED.includes(n) ? 'v' : 'f';
    if (o.p === 's' && n && !V.includes(n) && VOICED.includes(n)) o.p = 'z';
  }
  const key = word.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ς/g, 'σ'), hiatus = HIATUS.some(h => key.startsWith(h));
  for (let i = 1; i < out.length - 1 && !hiatus; i++) { // synizesis: unstressed i between a consonant and a vowel is a glide (παιδιά, ποιος)
    const o = out[i];
    // …but not after consonant + ρ/λ (αύριο, άγριος, Σεπτέμβριος): that cluster keeps the i a syllable
    if (o.p === 'i' && !o.s && !V.includes(out[i - 1].p) && V.includes(out[i + 1].p) && !('rl'.includes(out[i - 1].p) && out[i - 2] && !V.includes(out[i - 2].p))) {
      if (PAL[out[i - 1].p]) { out[i - 1].p = PAL[out[i - 1].p]; out.splice(i--, 1); } else o.p = 'j';
    }
  }
  return out.filter((o, i) => { // κ χ γ before e/i; double consonants read single (θάλασσα)
    const n = out[i + 1];
    if (n && FRONT.includes(n.p) && 'kxɣg'.includes(o.p)) o.p = PAL[o.p];
    return !(n && n.p === o.p && !V.includes(o.p));
  });
}

// phonemes → syllables [{ p: 'kal', s }]: the longest consonant run that can start a word goes with the next vowel
function syllables(ph) {
  const nuc = ph.flatMap((o, i) => V.includes(o.p) ? [i] : []);
  if (!nuc.length) return [{ p: ph.map(o => o.p).join(''), s: false }];
  const cut = [0];
  for (let k = 1; k < nuc.length; k++) {
    const run = ph.slice(nuc[k - 1] + 1, nuc[k]).map(o => o.p).join('');
    let b = 0; while (!onset(run.slice(b))) b++;
    cut.push(nuc[k - 1] + 1 + b);
  }
  return cut.map((c, k) => ({ p: ph.slice(c, cut[k + 1]).map(o => o.p).join(''), s: ph[nuc[k]].s }));
}

// Each run of Greek letters (with their marks) is a word; spaces, punctuation and anything else pass through.
// A word starts with a letter: a stray mark (Russian stress «мо́ре») isn't one.
const WORD = /\p{Script=Greek}[\p{Script=Greek}\p{M}]*/gu;
const words = (gr, f) => (gr || '').normalize('NFC').replace(WORD, w => f(syllables(phonemes(w))));

const HARD = { a: 'а', e: 'э', i: 'и', o: 'о', u: 'у' }, SOFT = { a: 'я', e: 'е', i: 'и', o: 'ё', u: 'ю' };
const CYR = { p: 'п', t: 'т', k: 'к', c: 'к', b: 'б', d: 'д', g: 'г', ɟ: 'г', f: 'ф', v: 'в', θ: 'тх', ð: 'д', s: 'с', z: 'з', x: 'х', ç: 'х',
  ɣ: 'гх', ʝ: 'й', m: 'м', n: 'н', ɲ: 'н', ŋ: 'н', l: 'л', ʎ: 'л', r: 'р', ʦ: 'ц', ʣ: 'дз', j: 'ь' };
// practical Cyrillic: θ тх, δ д, γ гх / й; after a palatal or glide the vowel is soft (παιδιά пэ-ДЬЯ, κιόλας КЁ-лас)
export const cyr = gr => words(gr, syl => {
  let prev = ' '; // not '': ''.includes would match any set
  return syl.map(({ p, s }) => {
    const t = [...p].map(q => { const r = V.includes(q) ? ('cçɟʎɲj'.includes(prev) ? SOFT : prev === 'ʝ' && q === 'e' ? SOFT : HARD)[q] : CYR[q]; prev = q; return r; }).join('');
    return s ? t.toUpperCase() : t;
  }).join('-');
});

// IPA: dots between syllables, ˈ before the stressed one. The glide surfaces as ç after a voiceless consonant, ɲ after m, ʝ otherwise.
export const ipa = gr => words(gr, syl => {
  let prev = ' ';
  return syl.map(({ p, s }, k) => (s ? 'ˈ' : k ? '.' : '') + [...p].map(q => {
    const r = q === 'j' ? ('ptfθsʦ'.includes(prev) ? 'ç' : prev === 'm' ? 'ɲ' : 'ʝ') : { ʦ: 'ts', ʣ: 'dz', g: 'ɡ' }[q] ?? q;
    prev = q; return r;
  }).join('')).join('');
});

// ELOT 743 (= ISO 843) Latin, as on Greek passports and road signs: letter by letter, tonos kept as an acute (Athína).
// αυ/ευ/ηυ → av/ev/iv before a vowel or voiced consonant, else af/ef/if (a tonos on υ goes to the first letter: Évvoia);
// μπ → b at the word's edges, mp inside; γγ γξ γχ → ng nx nch.
const EL = { α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x',
  ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o' };
export const elot = gr => (gr || '').normalize('NFC').replace(WORD, w => {
  // letters as { c: lower-case base, m: marks, up: capital }
  const L = [...w.normalize('NFD')].reduce((a, ch) => (/\p{M}/u.test(ch) && a.length ? a.at(-1).m += ch : a.push({ c: ch.toLowerCase(), m: '', up: ch !== ch.toLowerCase() }), a), []);
  const vu = L.map((l, i) => l.c === 'υ' && 'αεη'.includes(L[i - 1]?.c) && !l.m.includes('\u0308') && !L[i - 1].m); // αυ ευ ηυ
  L.forEach((l, i) => { if (vu[i]) [L[i - 1].m, l.m] = [l.m, '']; }); // the tonos moves back onto α/ε/η
  return L.map(({ c, m, up }, i) => {
    const p = L[i - 1]?.c, n = L[i + 1]?.c;
    let r = EL[c] ?? c;
    if (vu[i]) r = n && 'αεηιουωβγδζλμνρ'.includes(n) ? 'v' : 'f';
    else if (c === 'υ' && p === 'ο' && !m.includes('\u0308')) r = 'u';
    else if (c === 'γ' && 'γξχ'.includes(n)) r = 'n';
    else if (c === 'μ' && n === 'π' && (!i || i === L.length - 2)) r = 'b';
    else if (c === 'π' && p === 'μ' && (i === 1 || i === L.length - 1)) return '';
    return (up ? (L[i + 1]?.up || L[i - 1]?.up ? r.toUpperCase() : r[0].toUpperCase() + r.slice(1)) : r) + m; // ΘΕΑ THEA, Θέα Théa
  }).join('').normalize('NFC');
});
