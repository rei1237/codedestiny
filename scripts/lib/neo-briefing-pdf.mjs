import { chromium } from 'playwright';
import { assertSajuPillarClaims } from '../../worker/lib/saju-correction.js';
import { formatPillar, stemIndexOf, branchIndexOf } from '../../lib/korean-calendar/labels.js';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';

const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const number = i => String(i).padStart(2, '0');
const check = (condition, label) => { if (!condition) throw Error('CHECK_' + label); };

export const propertyQuestion = text => /부동산|상가|토지|아파트|매도|매수|주택|오피스텔|전세|집을?\s*팔|건물|임대차/.test(text);
export function briefingSections(order) {
  const chapters = [
    '네오의 전략 편지', '원국과 타고난 기질', '오행과 힘의 균형', '십성과 격국',
    '일과 사회적 역할', '배움과 인생 후반', '배우자와 가족', '재물과 선택 습관',
    '지나온 전환점', '자미두수 · 명궁과 신궁', '자미두수 · 신궁과 사회생활',
    '자미두수 · 돈과 마음', '자미두수 · 전택궁과 생활의 터전',
    '사주와 명반으로 본 인생 조언', '올해와 내년의 흐름',
  ];
  if (order.questions.some(q => q.readingMode === 'saju_ziwei')) {
    chapters.push('심층 명반 · 명궁과 형제궁, 부부궁', '심층 명반 · 자녀궁과 재백궁, 질액궁',
      '심층 명반 · 천이궁과 노복궁, 관록궁', '심층 명반 · 전택궁과 복덕궁, 부모궁');
  }
  order.questions.forEach((q,i) => {
    chapters.push(`질문 ${i+1} · 판단과 근거`);
    if (propertyQuestion(q.text)) chapters.push(`질문 ${i+1} · 계약과 문서운`, `질문 ${i+1} · 전택궁과 매매 조건`,
      `질문 ${i+1} · 명반에서 본 거래 상대와 금액`);
    if (q.readingMode === 'saju_ziwei') chapters.push(`질문 ${i+1} · 명반과 시기별 심층 분석`);
    chapters.push(`질문 ${i+1} · 시기와 변화`, `질문 ${i+1} · 갈림길`,
      `질문 ${i+1} · 대화와 협상`, `질문 ${i+1} · 실행 계획`);
  });
  return [...chapters,'네오의 마지막 편지'];
}

export function review(packet, draft) {
  check(isDeepMatch(packet.facts.pillars, draft?.pillars), 'PILLARS');
  check(draft.pages?.length === packet.sections.length, 'CHAPTERS');
  assertSajuPillarClaims(draft, packet.facts.pillars);
  const fields = [draft.subject, draft.email];
  const prose = [];
  draft.pages.forEach(({ title, paragraphs },i) => {
    check(title?.length <= 36 && Array.isArray(paragraphs) && paragraphs.length>=3 && paragraphs.length<=8, 'CHAPTER_FORMAT');
    check(paragraphs.join('').length >= (i===0?240:550), 'DEPTH');
    fields.push(title,...paragraphs);
    prose.push(...paragraphs);
  });
  check(new Set(prose).size===prose.length, 'DUPLICATE');
  check(draft.email?.includes('AI'), 'DISCLOSURE');
  check(fields.every(t => typeof t === 'string' && t.trim() && /[가-힣]/.test(t)), 'KOREAN');
  check(!/[\r\n]/.test(draft.subject) && !/무조건|반드시|100\s*%|매각 확정|[\w.-]+@|01[016789][- ]?\d{3,4}[- ]?\d{4}|\b(?:TODO|undefined)\b/i.test(fields.join('\n')), 'COPY');
}

function pillarPanel(pillars) {
  return '<div class="chart">' + ['year','month','day','hour'].map((key,i) => {
    const [stem, branch] = pillars[key];
    const label = formatPillar(stemIndexOf(stem), branchIndexOf(branch), 'hangul');
    return `<div>${['태어난 해','달','날','시각'][i]}<b>${label} · ${esc(pillars[key])}</b></div>`;
  }).join('') + '</div>';
}

function isDeepMatch(pillars, given) {
  return ['year','month','day','hour'].every(k => pillars[k] && given?.[k] === pillars[k]);
}

const style = `
@page{size:190mm 272mm;margin:0}
*{box-sizing:border-box}
@font-face{font-family:Pillar;src:local("Malgun Gothic"),local("Batang");unicode-range:U+4E00-9FFF}
body{margin:0;color:#213239;font-family:Pillar,"Noto Serif KR",Batang,serif;word-break:keep-all;overflow-wrap:anywhere}
article{--size:17px;--accent:#835323;position:relative;width:190mm;height:272mm;padding:13mm 16mm;background:#fcfbf6;break-after:page;border-top:2mm solid #183341}
article:last-child{break-after:auto}
header,footer,small,.chart,nav,figcaption{font-family:Pillar,"Noto Sans KR","Malgun Gothic",sans-serif}
header,footer{display:flex;align-items:center;justify-content:space-between;font-size:12px;letter-spacing:.07em;font-weight:600}
a{color:inherit;text-decoration:none}
header{border-bottom:1px solid #bcaa7b;padding-bottom:12px}
footer{position:absolute;left:16mm;right:16mm;bottom:10mm;border-top:1px solid #cfc7b6;padding-top:12px;color:#50626a}
small{display:block;color:var(--accent);font-size:14px;font-weight:700;letter-spacing:.08em;margin:28px 0 10px}
h1{font-weight:700;font-size:30px;line-height:1.45;letter-spacing:-.04em;margin:0 0 22px;text-wrap:balance}
p{font-size:var(--size);line-height:1.82;letter-spacing:-.025em;margin:0 0 .83em;white-space:pre-line}
p:first-of-type{font-weight:600;color:#184f54}
.sign{text-align:right;margin-top:18px;font-size:21px;font-weight:bold}
.cover{background:#132e3a;color:#fffdf4;border-color:#ba965c;--accent:#e6c38b;--size:18px}
.cover footer{color:#c9d7d8;border-color:#7d9499}
.cover p:first-of-type{color:#f8ddac}
.cover h1{font-size:34px}
figure{display:flex;align-items:center;gap:18px;margin:28px 0 22px}
figure img{width:76px;height:76px;border-radius:50%;object-fit:cover;border:1px solid #dbb97c}
figure small{margin:0 0 5px}
figcaption{font-size:14px}
.chart{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;border-block:1px solid #bcaa7b;margin:25px 0;font-size:13px;color:#665431}
.chart div{padding:13px 0}
.chart b{display:block;color:#183341;font-size:18px}
.chart div:nth-child(3){background:#e2eee9}
nav{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(var(--rows),auto);grid-auto-flow:column;column-gap:24px;margin-bottom:20px}
nav a{border-bottom:1px solid #e3ddd0;font-size:13.5px;padding:7px 0}
nav b{font-size:13px;color:#956633;margin-right:10px}
.stars{background:#f8f7fa;border-top-color:#524265;--accent:#75516e}
.stars p:first-of-type{color:#56426c}
.answer{--accent:#206663;border-top-color:#206663}
.palaces{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,119px);border:1px solid #bdb2bc;margin:28px 0}
.palaces div{padding:13px 11px;border:1px solid #d5cdd8;display:flex;flex-direction:column;justify-content:center;text-align:center;font-family:"Noto Sans KR","Malgun Gothic",sans-serif}
.palaces .center{grid-area:2/2/4/4;background:#322a43;color:#fff9ec;gap:10px}
.palaces .key{background:#ece5ef}
.palaces b{font-size:16px}
.palaces span{font-size:14px;margin-top:8px}
.compact small{margin-top:17px}
.compact h1{margin-bottom:15px;font-size:28px}
.compact p{line-height:1.72;margin-bottom:.72em}
`;

function chartPanel(z) {
  const cells = [...'사오미신진유묘술인축자해'].map(branch=>{
    const palace=z.palaces.find(p=>p.earthlyBranch===branch);
    check(palace,'ZIWEI');
    const key=[z.lifePalace,z.bodyPalace].includes(palace.name);
    return `<div class="${key?'key':''}"><b>${esc(palace.name)} · ${branch}</b><span>${esc(palace.mainStars.join(' · ')||'무주성')}</span></div>`;
  });
  return `<small>자미두수　 /　 열두 자리와 주성</small><h1>제 옆에 명반을 한 장 펼쳐 놓겠습니다</h1>
    <div class="palaces"><div class="center"><b>${esc(z.bureau.name)}</b>
    <span>명궁　${esc(z.palaces.find(p=>p.name===z.lifePalace).earthlyBranch)}<br>신궁　${esc(z.bodyPalace)}</span></div>${cells.join('')}</div>
    <p>먼저 명궁을 찾으세요. 이 자리에서 타고난 성향을 살펴봅니다. 그다음 가운데를 가로질러 정반대에 놓인 천이궁을 보세요. 바깥세상에서 드러나는 모습과 견주어 볼 수 있습니다.</p>
    <p>칸 아래에는 중심이 되는 별만 적었습니다. ‘무주성’이라고 적힌 곳은 맞은편 별을 참고해 읽습니다. 가운데 적힌 신궁은 살아가면서 내 힘을 주로 쏟게 되는 자리입니다.</p>`;
}

export function documentHtml(packet, draft, portrait) {
  review(packet,draft);
  const count=draft.pages.length+2;
  const pageNumber=i=>number(i===0?1:i<9?i+2:i+3);
  const frame=(n,theme,content)=>`<article id="p${n}" class="${theme}">
    <header><span>CODE DESTINY　 /　 NEO</span><span>개인 상담 편지　 ·　 ${esc(packet.asOf.replaceAll('-','.'))}</span></header>
    <main>${content}</main>
    <footer><a href="#p02">네오의 팩폭 작전 결정서　 /　 AI 상담　 ·　 차례로</a><span>${n}　 /　 ${number(count)}</span></footer>
  </article>`;
  const compact=packet.sections.length>24;
  const contents = packet.sections.map((s,i)=>{
    if (compact && ((s.startsWith('질문 ') && !s.endsWith('판단과 근거')) ||
       (s.startsWith('심층 명반') && !s.includes('명궁')))) return '';
    const label = compact && s.startsWith('질문 ') ? s.split(' ·')[0] : compact && s.startsWith('심층 명반') ? '심층 명반 12궁' : s;
    return `<a href="#p${pageNumber(i)}"><b>${pageNumber(i)}</b>${esc(label)}</a>`;
  }).filter(Boolean);
  contents.splice(9,0,'<a href="#p11"><b>11</b>나의 자미두수 명반</a>');
  const index = frame('02','',`<small>네오의 팩폭 작전 결정서</small><h1>이 편지를 읽는 순서</h1>
    <nav style="--rows:${Math.ceil(contents.length/2)}">${contents.join('')}</nav>
    ${pillarPanel(packet.facts.pillars)}
    <p>장 이름을 누르면 해당 쪽으로 이동합니다. 각 쪽 하단을 누르면 이곳으로 돌아옵니다.</p>
    <p>사주와 자미두수 계산 자료를 바탕으로 AI가 초안을 작성하고 네오가 검토하는 상담입니다. 중요한 계약과 금전 판단은 실제 자료와 전문가의 의견을 함께 확인해 주세요.</p>`);
  const pages = draft.pages.map(({title,paragraphs},i)=>{
    const section=packet.sections[i];
    const theme=!i?'cover':section.includes('자미두수')||section.includes('심층 명반')?'stars':section.startsWith('질문 ')?'answer':'';
    const kicker=i?`<small>${esc(section)}</small>`:
      `<figure><img src="data:image/webp;base64,${portrait}" alt="네오"><figcaption><small>네오의 팩폭 작전 결정서</small>당신께 보내는 전략 편지</figcaption></figure>`;
    return frame(pageNumber(i),theme,`${kicker}<h1>${esc(title)}</h1>
      ${paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')}
      ${i===draft.pages.length-1?'<div class="sign">네오 드림</div>':''}`);
  });
  pages.splice(1,0,index);
  pages.splice(10,0,frame('11','stars',chartPanel(packet.facts.ziwei)));
  return `<!doctype html><html lang="ko"><meta charset="utf-8"><title>네오의 전략 편지</title><style>${style}</style><body>${pages.join('')}</body></html>`;
}

export async function renderBriefing(packet, draft, output) {
  const folder = await realpath(dirname(resolve(output)));
  const rel = relative(await realpath(process.cwd()),folder);
  check((isAbsolute(rel) || rel === '..' || /^\.\.[\\/]/.test(rel)) && output.endsWith('.pdf'), 'PRIVATE_FOLDER');
  await writeFile(output, await briefingPdf(packet,draft), { flag:'wx', mode:0o600 });
  console.log(draft.subject + '\n\n' + draft.email);
}

export async function briefingPdf(packet,draft) {
  const portrait = await readFile('public/images/master-profiles/neo-strategy-portrait.webp','base64');
  const html = documentHtml(packet, draft, portrait);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    await page.setContent(html);
    await page.emulateMedia({ media:'print' });
    const ok = await page.evaluate(async () => {
      await document.fonts.ready;
      const fits = a => a.querySelector('main').getBoundingClientRect().bottom + 12 < a.querySelector('footer').getBoundingClientRect().top &&
        a.scrollWidth <= a.clientWidth;
      const pages = [...document.querySelectorAll('article')];
      pages.filter(a=>!fits(a)).forEach(a=>a.classList.add('compact'));
      for (const a of pages) {
        for (let size=16.5; !fits(a) && size>=14; size-=.25) a.style.setProperty('--size',size+'px');
      }
      await document.fonts.ready;
      return document.images[0].naturalWidth > 0 && pages.every(fits);
    });
    check(ok, 'PAGE_FIT');
    return await page.pdf({ preferCSSPageSize:true, printBackground:true, tagged:true, outline:true });
  } finally { await browser.close(); }
}
