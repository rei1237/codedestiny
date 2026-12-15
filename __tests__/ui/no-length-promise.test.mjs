import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALLOWED, findLengthPromises, lengthPromiseFiles, verifyNoLengthPromise } from '../../scripts/lib/length-promise.mjs';

// 결과 글자 수 약속 금지(2026-12-16 사용자 지시). CI 는 verify:consultation-voice 가 같은 검사를 부른다.
const root = process.cwd();
const scan = (file, mutate) => verifyNoLengthPromise({ root, files: [file], allowed: ALLOWED.filter((rule) => rule.file === file), minimumFiles: 1, read: (path) => mutate(readFileSync(path, 'utf8')) }).errors;

test('no customer copy promises a result length', () => {
  const result = verifyNoLengthPromise({ root });
  assert.deepEqual(result.errors, []);
  for (const file of ['index.html', 'public/i18n/ko.json', 'app/heukwol/page.tsx', 'lib/marketing/result-samples.json']) assert.ok(lengthPromiseFiles(root).includes(file), file);
});

test('the matcher knows every wording that was removed', () => {
  for (const line of ['약 5만 자', '총 2~3만 자 목표', '15챕터·3~4만자', '본문은 목표 20,700자예요', '20,000자 이상이며', '4만 자 분량', '이만 자', '30,000+ characters', '15 chapters, 30,000-40,000 characters', '本文20,000字以上', '3～4万字', '3萬字以上', '30 000 caractères', '30.000 Zeichen', '30,000 caracteres', 'hơn 30.000 ký tự', '30,000+ अक्षरों', '30,000 Aksara', 'reportScale:{minWords:50000}', 'A4 약 9~12장', '{policy.target[0]}~{policy.target[1]}자입니다', '目標文字数・本文', '(분량 3배)', '3x the length', '分量3倍', '篇幅是3倍']) assert.ok(findLengthPromises(line).length, line);
});

test('a promise to pad short chapters is caught in every locale it was published in', () => {
  for (const line of [
    "분량이 기준에 못 미치는 장은 자동으로 한 번 더 보강해 써요. 보강한 뒤에도 짧으면 그 상태 그대로 보내 드려요.",
    "Any chapter that falls short of the length standard is automatically reinforced once more. If it is still short after that, it is delivered as it is.",
    "分量が基準に届かない章は、自動でもう一度補強して書きます。補強後も短い場合は、その状態のままお届けします。",
    "篇幅未达标准的章节会自动再补写一次。补写后仍偏短的，会按当前状态交付。",
    "篇幅未達標準的章節會自動再補寫一次。補寫後仍偏短的，會按當前狀態交付。",
    "Kapitel, die den vorgesehenen Umfang nicht erreichen, werden automatisch noch einmal ergänzt. Sind sie danach immer noch zu kurz, werden sie so ausgeliefert.",
    "Los capítulos que no alcanzan la extensión prevista se refuerzan automáticamente una vez más. Si aun así quedan cortos, se entregan tal cual.",
    "Tout chapitre qui n'atteint pas la longueur prévue est automatiquement renforcé une fois de plus. S'il reste court ensuite, il est livré tel quel.",
    "जो अध्याय लंबाई के मानक से कम रहता है, उसे स्वतः एक बार और विस्तार से लिखा जाता है। उसके बाद भी छोटा रहे तो उसे उसी रूप में भेजा जाता है।",
    "Bab yang tidak mencapai panjang piawai akan diperkukuh secara automatik sekali lagi. Jika masih pendek selepas itu, bab tersebut dihantar seadanya.",
    "Hoofdstukken die de beoogde omvang niet halen, worden automatisch nog één keer aangevuld. Zijn ze daarna nog te kort, dan worden ze geleverd zoals ze zijn.",
    "Chương nào chưa đạt độ dài tiêu chuẩn sẽ được tự động bổ sung thêm một lần. Nếu sau đó vẫn ngắn, chương sẽ được gửi nguyên trạng.",
  ]) assert.ok(findLengthPromises(line).length, line);
});

test('input hints, chapter counts and name lengths are not promises', () => {
  for (const line of ['질문은 1,000자 이내로 적어 주세요', '20개 챕터 · 5막', '사주 8글자', '2,000자리', 'At least 8 characters', '27장 · 월별 리포트와 PDF', '50,000원', '2026年 12月']) assert.deepEqual(findLengthPromises(line), [], line);
});

test('mutation: an injected promise fails in the shell, a locale dictionary and a React page', () => {
  assert.match(scan('index.html', (text) => text.replace('궁합편 · 20개 챕터', '궁합편 · 20개 챕터 · 총 5만 자 목표')).join('\n'), /index\.html:\d+ .*5만 자/);
  assert.match(scan('index.html', (text) => text.replace('"reportScale":{"chapters":27}', '"reportScale":{"chapters":27,"minWords":50000}')).join('\n'), /minWords/);
  assert.match(scan('public/i18n/en.json', (text) => text.replace('Your innate nature', 'At least 20,000 characters')).join('\n'), /20,000 characters/);
  assert.match(scan('app/heukwol/page.tsx', (text) => text.replace('27장 리포트', '약 5만 자 리포트')).join('\n'), /5만 자/);
});

test('fail-closed: too few files and stale exceptions fail', () => {
  assert.match(verifyNoLengthPromise({ root, files: [], allowed: [] }).errors.join('\n'), /검사 대상이 0개/);
  assert.match(verifyNoLengthPromise({ root, files: ['app/heukwol/page.tsx'], minimumFiles: 1, allowed: [{ file: 'app/heukwol/page.tsx', text: 'gone', reason: 'x' }] }).errors.join('\n'), /더 이상 맞지 않는다/);
});
