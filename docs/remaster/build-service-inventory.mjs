// Run from the repository root. Read only tracked source and local registries.
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { buildPaidDeliveryInventory } from '../../scripts/lib/paid-delivery-inventory.mjs';
import { extractObjectLiteral } from '../../scripts/lib/feature-marketing-extract.mjs';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';
import { FREE_PROMO_GROUPS, freePromoItemHref } from '../../lib/marketing/free-promo.mjs';
import { FREE_FORTUNE_FEATURE_KEYS } from '../../lib/payment/free-fortune-policy.mjs';
import { PROMPT_HUB_TOOLS } from '../../lib/fortune/prompt-hub-template.js';
import { RECORD_SERVICES } from '../../lib/records/service-registry.js';
import * as musicPolicy from '../../lib/music-access-policy.js';
import { readMusicManifest } from '../../scripts/lib/payment-inventory.mjs';

const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const unique = values => [...new Set(values.filter(Boolean))];
const cell = value => String(value ?? '').replaceAll('|', '\\|').replace(/\s+/g, ' ').trim() || '미확인';
const table = (headers, rows) => [headers, headers.map(() => '---'), ...rows]
  .map(row => '| ' + row.map(cell).join(' | ') + ' |').join('\n');
const sourceLink = file => '[' + file + '](../../' + file.replaceAll('[','%5B').replaceAll(']','%5D') + ')';
const files = execFileSync('git', ['-c', 'core.fsmonitor=false', 'ls-files', '-z', '--', 'app', 'pages', 'worker', 'public/i18n'], {encoding:'utf8',maxBuffer:8*1024*1024}).split('\0').filter(Boolean);

const context = { window: {} };
vm.runInNewContext(read('js/core/service-registry.js'), context);
const home = context.window.__cdServiceRegistry;
const react = loadTsModule('app/_lib/serviceFeatureRegistry.ts').SERVICE_FEATURES;
const shell = read('index.html');
const visual = extractObjectLiteral(shell, 'FEATURE_VISUAL_DETAILS');
const art = json('lib/marketing/service-introduction-art.json');
const toss = json('docs/toss/full-service-inventory.json');
const paid = buildPaidDeliveryInventory();
const contracts = new Map(toss.productContracts.map(item => [item.productId,item]));
const byAlias = new Map();
const services = new Map();
for (const entry of toss.canonicalCandidates) {
  services.set(entry.id, { id:entry.id, previous:entry, entries:[], keys:[], labels:[], descriptions:[] });
  for (const id of entry.discoveryIds) byAlias.set(id, entry.id);
}
function add(id, row) {
  const key = byAlias.get(id) || id;
  const record = services.get(key) || {id:key,entries:[],keys:[],labels:[],descriptions:[]};
  if (row.name) record.name = row.name;
  record.entries.push(row.entry,row.detail);
  record.keys.push(row.featureKey,row.featureKeyTo);
  record.labels.push(row.price);
  record.descriptions.push(row.description);
  if (row.image) record.image = row.image;
  services.set(key,record);
}
for (const [id,v] of Object.entries(visual)) add(id,{name:v.title,entry:v.href || v.sourceAction,featureKey:v.featureKey});
for (const v of react) add(v.slug,{name:v.title,entry:v.launchRoute,detail:v.detailRoute,featureKey:v.featureKey,price:v.accessType,description:v.subtitle,image:v.image});
for (const v of home) add(v.id,{name:v.name,entry:v.href || v.action,featureKey:v.featureKey,featureKeyTo:v.featureKeyTo,price:v.price,description:v.resultFormat,image:v.image});

// The historical Toss workbook still points the independent past-life tile at the animal-face reader.
const faceTile = shell.match(/<button\b[^>]*\btarot-tile--pastlife-face\b[^>]*>[\s\S]*?<\/button>/)?.[0];
const faceAction = /data-action="([^"]+)"/.exec(faceTile)?.[1];
const faceProduct = /data-cd-price-key="([^"]+)"/.exec(faceTile)?.[1];
if (!faceAction || !faceProduct) throw new Error('Missing past-life service tile or pricing key');
add('past-life-face',{entry:'/ggulggul/?action='+faceAction,featureKey:faceProduct,
  price:FREE_FORTUNE_FEATURE_KEYS.includes(faceProduct) ? '무료' : undefined});

// Page-only tools that have their own user journey outside the discovery registries.
const pageTools = [
  ['business-api','기업용 운세 API','/business/api/','app/business/api/page.jsx'],
  ['recipes','연이의 오행 레시피','/recipes/','app/recipes/page.jsx'],
  ['yeoni-beauty','연이의 아우라 사진관','/yeoni-beauty/','app/yeoni-beauty/page.tsx'],
  ['neo-education','네오의 별빛 진로 지도','/neo-education/','app/neo-education/page.tsx'],
  ['saju-crystals','사주 원석 큐레이션','/saju/crystals/','app/saju/crystals/page.js'],
  ['records','꿀꿀운세 구매 기록','/records/','app/records/page.tsx'],
  ['yeongnyangi-library','영냥이 보관함','/yeongnyangi/library/','app/yeongnyangi/library/page.tsx'],
];
for (const [id,name,entry,file] of pageTools) {
  if (!files.includes(file)) throw new Error('Unknown service entry: '+file);
  const record = [...services.values()].find(item => item.entries.includes(entry) || item.previous?.webEntries.includes(entry));
  add(record?.id || id,{name,entry});
}

const serviceRows = [...services.values()].sort((a,b)=>a.id.localeCompare(b.id,'en')).map(item=>{
  const prev=item.previous;
  const name=item.name || prev?.evidence.find(row=>row.name)?.name || item.id;
  const historicalEntries=item.id==='past-life-face' ? [] : prev?.webEntries || [];
  return [item.id,name,unique([...item.entries,...historicalEntries]).join(' · '),
    unique(item.labels).join(' · '),unique([...item.keys,...(prev?.webProductIds || [])]).join(' · '),
    unique(item.descriptions).join(' · ') || prev?.inputContract,prev?.tossRoute,item.image || art[item.id]?.cardImage];
});
const paidRows=paid.products.map(product=>{
  const contract=contracts.get(product.featureKey);
  return [product.featureKey,product.label,product.priceKRW,product.allowedPaymentMethods.join(' · '),product.deliveryKind,
    contract?.inputRequirements?.join(' · '),product.generation ? sourceLink(product.generation) : undefined,
    product.serverRecovery ? sourceLink(product.serverRecovery) : undefined];
});
const pageFiles=files.filter(file=>/^app\/(?:.*\/)?page\.[jt]sx?$/.test(file));
const appPages=pageFiles.map(file=>['/'+file.split('/').slice(1,-1).filter(part=>!part.startsWith('(')&&!part.startsWith('@')).join('/'),sourceLink(file)]);
const nextApis=files.filter(file=>/^app\/(?:.*\/)?route\.[jt]s$|^pages\/api\/.*\.[jt]sx?$/.test(file));
const dispatch=read('worker/index.js');
const apiPaths=unique([...dispatch.matchAll(/(?:pathname\s*===\s*|pathname\.startsWith\(\s*)["'](\/(?:api|v1)(?:\/[^"']*)?)["']/g)].map(match=>match[1])).sort();
const workerRoutes=files.filter(file=>/^worker\/(?:routes\/.*|[^/]+\/(?:.*-)?routes|payments\/index)\.[jt]s$/.test(file));
const modelRows=[];
for(const file of files.filter(file=>/^worker\/.*\.[jt]s$/.test(file))){
  const source=read(file);
  if(!source.includes('mongoose.model('))continue;
  const names=unique([...source.matchAll(/mongoose\.model\(\s*["'](\w+)["']/g)].map(match=>match[1]));
  const indexes=[...source.matchAll(/(\w+)\.index\(\s*\{([^}]+)\}/g)].map(match=>match[1]+': '+match[2].trim());
  modelRows.push([sourceLink(file),names.join(', ') || '동적 모델명',unique(indexes).join(' / ') || '스키마 필드 및 정본 참조']);
}
const localeFiles=files.filter(file=>/^public\/i18n\/[\w-]+\.json$/.test(file));
const freeRows = FREE_PROMO_GROUPS.flatMap(group => group.items.map(item =>
  [group.id, item.ko, item.policyKey || item.freeStart, freePromoItemHref(item)]
));
const toolRows = Object.entries(PROMPT_HUB_TOOLS).map(([id,tool]) =>
  [id, tool.label, tool.answerSections.join(' · ')]
);
const libraryRows = RECORD_SERVICES.map(item => [item.id, item.name, item.character, item.featureKey,
  item.href, item.resultPath, item.collection || item.model, item.format]);
const music = readMusicManifest(read('app/music/_data/musicManifest.ts'), musicPolicy);
const musicRows = music.products.map(track => [track.purchaseFeatureKey, track.title, track.artistName, track.priceKRW]);
const introductions = new Map();
for (const [alias, {copy}] of Object.entries(json('lib/marketing/feature-marketing-copy.generated.json').items)) {
  const row = introductions.get(copy.featureId) || {copy, aliases: []};
  row.aliases.push(alias);
  introductions.set(copy.featureId, row);
}
const introductionRows = [...introductions.values()].map(({copy, aliases}) => [
  copy.featureId, copy.category, copy.headline, aliases.join(' · '), copy.badge, copy.ctaLabel,
]);
const amounts=new Intl.NumberFormat('ko-KR');
const md = [
  '# 서비스·상품·실행 경로 원장',
  '저장소 루트에서 '+String.fromCharCode(96)+'node docs/remaster/build-service-inventory.mjs'+String.fromCharCode(96)+'로 갱신한다. 웹 홈과 React, 셸의 실제 정본을 기존 토스 별칭 및 제품별 계약과 연결했다. 이 표는 결제 정책을 설정하지 않는다.',
  '## 집계',
  '- 홈 카드 '+home.length+'개, React 카드 '+react.length+'개, 셸 소개 '+Object.keys(visual).length+'개다. 토스 원장의 이전 서비스 후보 '+toss.canonicalCandidates.length+'개와 대조한 탐색·추가 기능 행은 '+serviceRows.length+'개다. 카드에 명시적으로 무료라고 적힌 항목 '+home.filter(v=>v.price==='무료').length+'개와 무료 시작 '+home.filter(v=>v.price==='무료 시작').length+'개를 별도로 센다. 사이트 전체의 무료·유료 수는 한 기능 안의 유료 확장·할인·역사적 상품을 정리해야 확정할 수 있다.',
  '- 서버 상품 키 '+paidRows.length+'개. 분류는 '+Object.entries(paid.deliveryKindCounts).map(([k,v])=>k+' '+v+'개').join(', ')+'다. 판매 종료·등록 전용 키도 포함한다. 동적 음악 다운로드와 스토어 SKU의 별도 집계는 [결제 자산 원장](../payments/payment-inventory.md)에서 다룬다.',
  '- Next 화면 패턴 '+appPages.length+'개, Next API·리소스 핸들러 '+nextApis.length+'개, Worker 라우트 파일 '+workerRoutes.length+'개다. 동적 세그먼트는 패턴 하나로 센다. 운영 DB 인덱스 및 사용자별 접근은 이 소스 추출로 판정할 수 없다.',
  '## 서비스 찾기',
  '입구·상세·홈 액션을 같은 행에서 찾을 수 있다. 정책 열에는 홈 표시와 React 분류 원문을 표시한다. 기존 토스 원장의 입력·장·결과 렌더러·소유 보관함은 ID별 [전체 계약](../toss/full-service-inventory.json)에서 확인한다. Android 실기기·언어별 렌더링·모델별 산출물 실행 여부는 [검증표](QA_MATRIX.md)에 증거가 있는 범위에서만 인정한다.',
  table(['서비스 ID','표시명','웹 진입·상세 또는 액션','표시 정책','상품 키','결과 또는 입력 계약','토스 경로(기존 원장)','대표 그림'],serviceRows),
  '<details><summary>서비스 소개 문구와 URL·액션 별칭 '+introductionRows.length+'개 기능</summary>\n\n'+table(['기능 ID','분류','소개 제목','별칭','표시','진입 버튼'],introductionRows)+'\n\n</details>',
  '## 무료 운세와 한 화면에 모인 기능',
  '정책 정본에 무료 기능 키 '+FREE_FORTUNE_FEATURE_KEYS.length+'개가 있다. 아래는 무료 홍보 목록에 실제로 노출되는 입구다. 사주 결과 하위 카드와 독립 페이지가 섞여 있어 각각을 별도 서비스로 더하지 않는다.',
  table(['분류','이름','무료 정책 키 또는 시작 도구','실행 경로'],freeRows),
  '무료 프롬프트 허브에서는 당사주·구성학·육효를 포함해 '+toolRows.length+'개 도구를 제공한다. 각 입력을 구조화한 상담용 프롬프트가 이 화면의 결과다. [프롬프트 허브](../../app/fortune/prompt-hub/page.tsx)',
  table(['도구 ID','도구','요청하는 답변 구성'],toolRows),
  '달빛 연화당의 명상·긍정 확언·108배는 하나의 공간 안에서 고른다. 운명의 꽃 아틀리에는 정적 홈의 꽃 스튜디오 액션으로 연다. 다이어리의 오늘 퀘스트와 운명의 나침반의 퀘스트는 서로 다른 화면이다. [연화당 메뉴](../../app/moonlit-lotus/_components/FeatureMenu.tsx) · [다이어리](../../app/diary/_components/DiaryDailyQuest.tsx) · [나침반](../../app/destiny-compass/_components/TodayQuest.tsx)',
  '## 기록·재열람',
  '꿀꿀운세의 기록 원장에서 현재 레코드 종류 '+libraryRows.length+'개를 읽었다. 영냥이 상담은 /yeongnyangi/library/에서 계정 소유 결과를 확인한다. 저장 모델이 같아도 두 브랜드의 보관함 소유 조건은 별개다.',
  table(['기록 ID','화면 이름','담당 캐릭터','대표 상품 키','진입','저장 결과 경로 접두사','컬렉션 또는 모델','형식'],libraryRows),
  '## 서버 상품과 전달',
  '금액은 현재 카탈로그의 원화 기준값이다. 실제 주문 금액은 요청 시 서버 판정을 따른다. 표의 허용 수단은 PASS 이용권, DIRECT_KRW 단건 결제, MOONLIGHT_STONE 월정석이다. 과거 원장의 입력 계약에는 당시의 설명을 그대로 표시한다. 전달 분류가 historical 또는 registry-only인 행은 기존 결과와 등록 정보를 추적하는 데 사용한다.',
  table(['상품 키','상품명','기준 금액(원)','수단','전달 분류','기존 입력 계약','생성·제공 코드','서버 복구 코드'],paidRows.map(row=>row.map((v,i)=>i===2?amounts.format(v):v))),
  '<details><summary>음악 다운로드 '+musicRows.length+'개 상품</summary>\n\n음원 '+music.manifestEntries+'개에서 실제 구매가 필요한 다운로드 키를 추출했다. 재생과 다운로드의 정책은 별도로 관리된다.\n\n'+table(['구매 키','곡명','아티스트','기준 금액(원)'],musicRows)+'\n\n</details>',
  '## 코드 실행 표면',
  '공개·개인·관리자 화면을 모두 포함한다. 아래의 파일 존재는 접근 권한이나 SEO 색인을 의미하지 않는다. 쿼리·액션 기반 셸 진입은 위의 서비스 표 및 [기능 지도](../FEATURE_MAP.md)를 함께 본다.',
  '<details><summary>Next 화면 및 동적 경로</summary>\n\n'+table(['경로 패턴','정본'],appPages)+'\n\n</details>',
  '<details><summary>Worker API 분기 및 핸들러, Next 리소스 라우트</summary>\n\n'+
    '아래 접두사는 Worker 진입점에서 비교하는 리터럴이다. 매개변수·서브경로와 HTTP 메서드는 해당 핸들러에 정의돼 있다.\n\n'+apiPaths.map(item=>'- '+item).join('\n')+'\n\n'+[...workerRoutes,...nextApis].map(item=>'- '+sourceLink(item)).join('\n')+'\n\n</details>',
  '<details><summary>MongoDB 모델과 명시적 복합·단일 인덱스 선언</summary>\n\n'+
    '모델명과 schema.index의 필드 선언을 추출했다. 필드 옵션, unique·TTL·partialFilterExpression 및 동적 이름은 원본에 있다. 운영 DB에는 접속하지 않았다.\n\n'+table(['선언 위치','모델명','스키마별 인덱스 필드'],modelRows)+'\n\n</details>',
  '## 근거를 더 확인할 수 있는 곳',
  '- 모델 및 프롬프트는 상품별 생성 코드와 [LLM 검수](LLM_QUALITY_AUDIT.md)를 따른다. 운영 모델·프롬프트 재정의 값은 저장된 운영 호출 증빙이 있어야 확정할 수 있다.',
  '- 시각 자료와 설명은 [웹툰 검수](WEBTOON_ASSET_AUDIT.md), 공개 라우트의 색인·검색 의도는 [마케팅 검수](MARKETING_AUDIT.md)와 [SEO 원장](../seo/)에서 확인한다.',
  '- 번역 사전 파일 '+localeFiles.length+'개는 '+localeFiles.map(file=>file.split('/').pop().replace('.json','')).join(', ')+'다. 언어 사전 존재와 기능별 번역 제공 여부는 개별적으로 확인한다.',
  '- 백엔드 진입과 저장 책임은 [실행 지도](../../ARCHITECTURE.md), 보관함 분리·보존은 [구매 기록 규칙](../context/library-preservation.md), Worker 배포와 예약 작업은 '+sourceLink('worker/wrangler.toml')+'에서 확인한다.',
].join('\n\n')+'\n';
const target='docs/remaster/SERVICE_INVENTORY.md';
if(process.argv.includes('--check')){
  if(read(target)!==md)throw new Error('Service inventory is stale: '+target);
}else{
  fs.writeFileSync(target,md);
}
console.log('services='+serviceRows.length+' products='+paidRows.length+' pages='+appPages.length+' nextHandlers='+nextApis.length+' workerFiles='+workerRoutes.length+' modelFiles='+modelRows.length);
