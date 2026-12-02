import test from 'node:test';
import assert from 'node:assert/strict';
import { foreignIn } from '../js/util.js';

test('foreignIn finds non-Greek letters only in Greek fields', () => {
  const ok = { gr: 'ο καλός', ex: 'Είναι καλός, ΐ ΰ!', forms: 'мн.: οι θάλασσες · аор.: έφαγα · буд.: θα φάω', ru: 'хороший', tr: 'ка-ЛОС' };
  assert.equal(foreignIn(ok), '');
  assert.equal(foreignIn({ gr: 'o καλός', ex: 'Είναι kαλός.' }), 'gr: o (латинская «o»); ex: kαλός. (латинская «k»)');
  assert.equal(foreignIn({ gr: 'το κафέ' }), 'gr: κафέ (кириллическая «а», кириллическая «ф»)');
  assert.equal(foreignIn({ forms: 'мн.: οι κaφέδες' }), 'forms: κaφέδες (латинская «a»)');
  assert.equal(foreignIn({ forms: 'мн οι καφέδες' }), 'forms: мн (кириллическая «м», кириллическая «н»)');
});

test('foreignIn catches a Cyrillic letter before a period', () => {
  assert.equal(foreignIn({ ex: 'Είναι κρύо.' }), 'ex: κρύо. (кириллическая «о»)');
  assert.equal(foreignIn({ forms: 'мн.: οι νερά, κρύо.' }), 'forms: κρύо. (кириллическая «о»)');
  assert.equal(foreignIn(null), '');
});
