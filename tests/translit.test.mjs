import test from 'node:test';
import assert from 'node:assert/strict';
import { cyr, ipa, elot } from '../js/translit/greek.js';

// [greek, Cyrillic, IPA]: θ тх, δ д, γ гх / й; synizesis, αυ/ευ voicing, μπ/ντ/γκ, γγ, τσ/τζ, σ before voiced, diaeresis, doubles
const W = [
  ['η καλημέρα', 'и ка-ли-МЭ-ра', 'i ka.liˈme.ra'],
  ['η θάλασσα', 'и ТХА-ла-са', 'i ˈθa.la.sa'],
  ['ευχαριστώ', 'эф-ха-ри-СТО', 'ef.xa.riˈsto'],
  ['ο φούρνος', 'о ФУР-нос', 'o ˈfur.nos'],
  ['τα παιδιά', 'та пэ-ДЬЯ', 'ta peˈðʝa'],
  ['η δουλειά', 'и ду-ЛЯ', 'i ðuˈʎa'],
  ['ποιος', 'пьёс', 'pços'],
  ['γεια σου', 'йа су', 'ʝa su'],
  ['η γιαγιά', 'и йа-ЙА', 'i ʝaˈʝa'],
  ['ο κόσμος', 'о КО-змос', 'o ˈko.zmos'],
  ['η Αθήνα', 'и а-ТХИ-на', 'i aˈθi.na'],
  ['η Ευρώπη', 'и э-ВРО-пи', 'i eˈvro.pi'],
  ['αυτός', 'а-ФТОС', 'aˈftos'],
  ['το τσάι', 'то ЦА-и', 'to ˈtsa.i'],
  ['το ρολόι', 'то ро-ЛО-и', 'to roˈlo.i'],
  ['κοροϊδεύω', 'ко-ро-и-ДЭ-во', 'ko.ro.iˈðe.vo'],
  ['ταΐζω', 'та-И-зо', 'taˈi.zo'],
  ['η λάμπα', 'и ЛАМ-ба', 'i ˈlam.ba'],
  ['το μπάνιο', 'то БА-нё', 'to ˈba.ɲo'],
  ['ο άγγελος', 'о АН-ге-лос', 'o ˈaŋ.ɟe.los'],
  ['η γκαρσόνα', 'и гар-СО-на', 'i ɡarˈso.na'],
  ['η ντομάτα', 'и до-МА-та', 'i doˈma.ta'],
  ['το χιόνι', 'то ХЁ-ни', 'to ˈço.ni'],
  ['τα χέρια', 'та ХЕ-рья', 'ta ˈçe.rʝa'],
  ['μια', 'мья', 'mɲa'],
  ['το ταξί', 'то та-КСИ', 'to taˈksi'],
  ['η εκκλησία', 'и э-кли-СИ-а', 'i e.kliˈsi.a'],
  ['ο δρόμος', 'о ДРО-мос', 'o ˈðro.mos'],
  ['το γάλα', 'то ГХА-ла', 'to ˈɣa.la'],
  ['γράφω', 'ГХРА-фо', 'ˈɣra.fo'],
  ['ο ήλιος', 'о И-лёс', 'o ˈi.ʎos'],
  ['εύκολος', 'ЭФ-ко-лос', 'ˈef.ko.los'],
  ['το τζάμι', 'то ДЗА-ми', 'to ˈdza.mi'],
  ['η Θεσσαλονίκη', 'и тхэ-са-ло-НИ-ки', 'i θe.sa.loˈni.ci'],
  ['η ψυχή', 'и пси-ХИ', 'i psiˈçi'],
  ['Πώς σε λένε;', 'ПОС сэ ЛЭ-нэ;', 'ˈpos se ˈle.ne;'],
  ['ο/η φίλος', 'о/и ФИ-лос', 'o/i ˈfi.los'],
  // ι keeps its syllable: after consonant + ρ/λ, and in the HIATUS list
  ['αύριο', 'А-ври-о', 'ˈa.vri.o'],
  ['ο Σεπτέμβριος', 'о сэ-ПТЭМ-ври-ос', 'o seˈptem.vri.os'],
  ['η οικογένεια', 'и и-ко-ЙЕ-ни-а', 'i i.koˈʝe.ni.a'],
  ['το πανεπιστήμιο', 'то па-нэ-пи-СТИ-ми-о', 'to pa.ne.piˈsti.mi.o'],
  ['δεξιά', 'дэ-кси-А', 'ðe.ksiˈa'],
  ['η Κυριακή', 'и ки-ри-а-КИ', 'i ci.ri.aˈci'],
  ['η αλήθεια', 'и а-ЛИ-тхья', 'i aˈli.θça'],
  ['διαβάζω', 'дья-ВА-зо', 'ðʝaˈva.zo'],
  ['το αβγό', 'то а-ВГХО', 'to aˈvɣo'],
];

test('Cyrillic and IPA', () => {
  for (const [g, c, i] of W) { assert.equal(cyr(g), c, g); assert.equal(ipa(g), i, g); }
});

test('ELOT 743', () => {
  for (const [g, l] of [['η Αθήνα', 'i Athína'], ['ευχαριστώ', 'efcharistó'], ['η Εύβοια', 'i Évvoia'], ['αύριο', 'ávrio'],
    ['ο φούρνος', 'o foúrnos'], ['το μπάνιο', 'to bánio'], ['η λάμπα', 'i lámpa'], ['ο άγγελος', 'o ángelos'],
    ['η ψυχή', 'i psychí'], ['κοροϊδεύω', 'koroïdévo'], ['ΜΠΑΜΠΑΣ', 'BAMPAS'], ['ΘΕΑ', 'THEA'], ['Θέα', 'Théa']]) assert.equal(elot(g), l, g);
});

test('empty and non-Greek input pass through', () => {
  assert.equal(cyr(undefined), ''); assert.equal(cyr('мо́ре и́'), 'мо́ре и́'); assert.equal(ipa('x\u0301 α'), 'x\u0301 a'); assert.equal(elot('о́'), 'о́'); assert.equal(ipa('ok'), 'ok'); assert.equal(elot(''), '');
});
