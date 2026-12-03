import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const json = file => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
const glossary = json('i18n/glossary.json').terms;
const hindi = json('public/i18n/hi.json');
const locales = ['en', 'ja', 'zh-CN', 'zh-TW', 'vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms'];

test('the translation glossary supplies each requested Saju term in every target locale', () => {
  for (const term of ['사주', '십성', '용신', '대운', '신살']) {
    for (const locale of locales) assert.ok(glossary[term][locale]?.trim(), `${term}/${locale}`);
  }
});

test('Hindi keeps the ten-year cycles and Sukuyo apart from Vedic dasha and nakshatra', () => {
  assert.match(glossary['대운'].hi, /दस साल/);
  assert.match(hindi.shell.lifebookTileBody.lifebookTileFeatures.k1tdarhm, /दस वर्षीय/);
  assert.match(hindi.sajuEngine.se_20856_prop_label, /दस वर्षीय/);
  assert.match(hindi.home.nav.aiLifeFortuneMeta, /दस वर्षीय/);
  assert.match(hindi.result.sections.currentSeasonIntro, /दस वर्षीय/);
  assert.match(hindi.sajuQuantum.sq_13210_prop_message, /सुकुयो/);
  assert.match(hindi.home.premiumArchive.vedicPoint2, /दशा/);
  const fusion = hindi.shell.premiumVvipCollection.featCollectionGrid.n2727.ariaLabel;
  assert.match(fusion, /चंद्र पड़ाव/);
  assert.match(fusion, /भारत के 27 नक्षत्र/);
});

test('the localized home introductions match the authoring source that can rebuild them', () => {
  const key = 'shell.normalLogo.moonHeroCopy.kbm4p3d';
  const authoring = json('i18n/authored/shell-01.json')[key];
  for (const locale of ['ko', ...locales]) {
    const dictionary = json(`public/i18n/${locale.toLowerCase()}.json`);
    assert.equal(dictionary.shell.normalLogo.moonHeroCopy.kbm4p3d, authoring[locale], locale);
  }
});
