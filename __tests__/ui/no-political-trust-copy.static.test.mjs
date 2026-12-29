import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { trustStoriesCopy } from '../../lib/brand/trust-stories.mjs';

// 신뢰·마케팅의 정치 주장은 제한한다. 2026-10-04 사용자 요청으로 날짜·원문을 갖춘 기존 기록 3건만 복원한다.
const ROOTS = ['app', 'templates', 'lib/brand', 'lib/seo/public-record-copy.mjs', 'lib/marketing/trust-record.mjs', 'js/core/saju/bundle-offer.js', 'js/feature-detail-panels.mjs', 'i18n/authored', 'store-assets'];
const POLITICAL = /대통령|탄핵|윤석열|이재명|대선|president/gi;
// 티스토리 자막과 확장자 없는 라이선스도 본문 검사에 포함한다. ZIP의 원본은 같은 폴더에서 검사한다.
const TEXT = new Set(['', '.css', '.csv', '.html', '.js', '.json', '.jsx', '.md', '.mjs', '.mts', '.ts', '.tsx', '.txt', '.vtt']);
const BINARY = new Set(['.png', '.webp', '.jpg', '.jpeg', '.svg', '.ico', '.gif', '.avif', '.zip']);
// 유명인 사주 데이터 속 정치인은 신뢰 문구가 아니라 인물 데이터라 유지한다(2026-10-01 사용자 결정). 숫자는 정확히 맞아야 해서, 새 문구는 허용목록에 묻히지 않는다.
const ALLOWED = {
  'app/yeongnyangi/_home/RoomPresence.tsx': { count: 4, reason: '2026-12-03 사용자 요청: 방의 첫 대사와 2024년 5월 공개 풀이를 2025년 파면 결정 비교 문서에 연결' },
  'app/neo-consultation/NeoConsultationClient.tsx': { count: 6, reason: '2026-10-28 사용자 승인: 2025년 공개 기록 두 건과 한계를 함께 설명하고 원문 비교에 연결' },
  'app/yeongnyangi/_home/prologue-scenes.json': { count: 5, reason: '사용자 승인: 원문과 헌재 결정에 연결한 네오 웹툰 기록 및 창작 장면의 대체 텍스트' },
  'app/yeongnyangi/_home/home-data.ts': { count: 14, reason: '2026-10-05 승인: 원문에 연결된 대통령 기록과 공개 반응, 사실과 구분한 프롤로그' },
  'app/components/FounderTrust.tsx': { count: 1, reason: '2026-10-05 승인: 원문에 연결된 대통령 기록과 공개 반응, 사실과 구분한 프롤로그' },
  'app/components/TrustStories.tsx': { count: 4, reason: '2026-10-05 승인: 원문에 연결된 대통령 기록과 공개 반응, 사실과 구분한 프롤로그' },
  'app/_entry/EntryWebtoon.tsx': { count: 1, reason: '2026-11-07 사용자 요청: 진입 웹툰 — 승인 기록을 trust-stories.mjs에서 읽는 식별자 1건, 새 문구 없음' },
  'app/_entry/ReviewCards.tsx': { count: 1, reason: '2026-11-07 사용자 요청: 진입 웹툰 — 공개 반응을 trust-stories.mjs에서 읽는 식별자 1건, 새 문구 없음' },
  'lib/brand/trust-stories.mjs': { count: 26, reason: '2026-10-05 승인: 원문에 연결된 대통령 기록과 공개 반응, 사실과 구분한 프롤로그' },
  'lib/brand/differentiation-faqs.mjs': { count: 7, reason: '2026-10-22 사용자 요청: 차별점 FAQ에 대통령 공개 기록 제작자 소개. 주석 1건 포함, 적중률·보장 표현 제외. 2026-10-31 사용자 요청: "잘 맞나요?" 문항이 공개 기록 이름 1건을 가리킴' },
  'app/faq/page.js': { count: 1, reason: '2026-10-22 사용자 요청: 차별점 FAQ가 가리키는 공개 분석 기록 칩 1건' },
  'app/insights/[slug]/page.js': { count: 1, reason: '공개 기록 페이지에만 가시 FAQ와 일치하는 schema 적용' },
  'app/business/api/page.jsx': { count: 2, reason: '2026-11-08 사용자 지정 기업 API 제목과 원문 링크. 공개 기록의 시점과 사건 방식 차이를 함께 표시' },
  'lib/seo/public-record-copy.mjs': { count: 34, reason: '2026-11-19 사용자 요청: 기존 단일 공개 원문 비교 페이지의 제목·설명·본문·FAQ에서 2025년 탄핵 가능성 언급과 당선 연도를 공식 기록에 연결. 정확한 날짜·방식·적중률은 보장하지 않음' },
  'lib/marketing/trust-record.mjs': { count: 4, reason: '2026-12-29 승인: 홈·전체·축약에 쓰는 기록 제목 공통 1건과 근거 식별자 2건. 2026-11-19: 결제 화면의 링크는 유지하고 공개 화면에서만 기존 비교 문서로 연결하는 명시적 링크 제목 1건. 적중·유일·방식 일치 없음' },
  'js/core/saju/bundle-offer.js': { count: 2, reason: '2026-11-15 사용자 결정: 라이트 사주 결제 안내 하단 신뢰 띠 축약 문구 1건 + 공개 기록 경로 1건(trust-record.mjs 사본, decision-facts 테스트가 대조). 적중·유일·방식 일치 없음' },
  'app/insights/public-record-article.js': { count: 3, reason: '2026-10-05 승인한 원문 3건의 날짜·사건·일치 한계 비교 문서' },
  'i18n/authored/globalReading-01.json': { count: 2, reason: '2026-10-05 해외 현지화 요청: 기존 공개 기록 소개 번역, 미래 적중 보장 제외' },
  'i18n/authored/homeOverseas-01.json': { count: 3, reason: '2026-10-06 현지화 요청: 기존 공개 기록 제목·설명을 번역 키로 이동. 아래에서 기존 원문과 정확히 대조' },
  'app/saju/destiny-bias/lib/celebrityProfiles.ts': { count: 2, reason: '유명인 사주 데이터(정치인 프로필) — 인물 데이터, 유지' },
  'i18n/authored/shellRuntime-05.json': { count: 18, reason: '유명인 사주 소개 문구(역대 대통령 경력) — 인물 데이터, 유지' },
  'i18n/authored/shellRuntime-12.json': { count: 3, reason: '유명인 인생 단계 라벨 — 인물 데이터, 유지' },
  'i18n/authored/shellRuntime-15.json': { count: 3, reason: '유명인 인생 사건 문구 — 인물 데이터, 유지' },
  'i18n/authored/shellRuntime-17.json': { count: 3, reason: '유명인 인생 사건 문구(임시정부 주석) — 인물 데이터, 유지' },
  'i18n/authored/shellRuntime-18.json': { count: 3, reason: '"class president"(반장, 비정치) + 유명인 인생 단계 라벨 — 인물 데이터, 유지' },
};

function* walk(entry) {
  if (!statSync(entry).isDirectory()) { yield entry; return; }
  for (const name of readdirSync(entry)) yield* walk(path.posix.join(entry, name));
}

test('user-facing sources restrict political terms to celebrity data and owner-requested original records', () => {
  const home = JSON.parse(readFileSync('i18n/authored/homeOverseas-01.json', 'utf8'));
  for (const key of ['recordsTitle', 'recordsLead']) assert.equal(home['home.overseasCopy.' + key].ko, trustStoriesCopy[key]);
  const found = {};
  for (const root of ROOTS) {
    for (const file of walk(root)) {
      const ext = path.extname(file).toLowerCase();
      if (BINARY.has(ext)) continue;
      assert.ok(TEXT.has(ext), `${file}: unclassified extension, add it to TEXT or BINARY`);
      const count = (readFileSync(file, 'utf8').match(POLITICAL) || []).length;
      if (count) found[file] = count;
    }
  }
  for (const [file, count] of Object.entries(found)) {
    assert.ok(ALLOWED[file], `${file}: ${count} political term(s) in user-facing copy`);
    assert.equal(count, ALLOWED[file].count, `${file}: allowlisted count changed (${ALLOWED[file].reason})`);
  }
  for (const file of Object.keys(ALLOWED)) assert.ok(found[file], `${file}: no longer matches, drop it from the allowlist`);
});
