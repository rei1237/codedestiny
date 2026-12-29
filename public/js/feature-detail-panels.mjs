import { isFreeFortuneFeatureKey, normalizeFreeFortuneFeatureKey } from './core/free-fortune-policy.mjs';
import { currentFreeCraftedPanel, currentFreeCraftedNotice, FREE_CRAFTED_NOTICE } from './free-crafted-panel-policy.mjs';
import { renderConsultationSampleGuide } from './consultation-sample-guide.mjs';
import { PAID_DELIVERY_PROMISE } from './core/delivery-promise.mjs';
import { renderBasicFortuneDetail } from './basic-fortune-detail.mjs';
/** The static popup and React pages render the same escaped, display-only panels. */
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const safeImage = value => {
  const text = String(value || '');
  if (/^\/(?!\/)/.test(text)) return text;
  try { const url = new URL(text); return url.protocol === 'https:' && ['assets.code-destiny.com', 'code-destiny.com'].includes(url.hostname) ? url.href : ''; }
  catch { return ''; }
};
const themeNames = new Set(['rose', 'emerald', 'navy', 'violet', 'indigo', 'saffron', 'burgundy']);

function transcriptBody(panel) {
  const text = String(panel.text || '');
  const title = String(panel.title || '').replace(/\s/g, '');
  let length = 0;
  for (let index = 0; index < text.length && length < title.length; index++) {
    if (/\s/.test(text[index])) continue;
    if (text[index] !== title[length++]) return text;
    if (length === title.length) return text.slice(index + 1).trimStart();
  }
  return text;
}

const craftedPanels = detail => (detail?.panels || []).filter(panel => safeImage(panel.src) && panel.text).map(panel => currentFreeCraftedPanel(detail, panel));
const currentAccessCard = panel => `<section class="craftedCoverCopy featureDetailPanel" data-current-free-access><h3>${escape(panel.title)}</h3><p><strong>${escape(FREE_CRAFTED_NOTICE)}</strong></p><p style="white-space:pre-line">${escape(transcriptBody(panel))}</p></section>`;
// 그림 속 글자가 낡은 패널(다시 그릴 원고 렌더러가 없다)은 manifest 의 textCard 로 그림 대신 글 카드로 그린다.
const textCard = panel => `<section class="craftedCoverCopy featureDetailPanel" data-text-card><h3>${escape(panel.title)}</h3><p style="white-space:pre-line">${escape(transcriptBody(panel))}</p></section>`;
const asText = panel => panel.currentFreeAccess || panel.textCard;
const won = value => Number(value) > 0 ? `${Number(value).toLocaleString('ko-KR')}원` : '';
const chevron = '<svg class="craftedCardChevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// 생성기가 master-profiles.ts 에서 붙인 마스터만 그린다 — 원본 manifest 의 키 문자열은 건너뛴다.
const craftedMasters = detail => (Array.isArray(detail.masters) ? detail.masters : []).filter(master => /^[A-Za-z]+$/.test(master?.key || '') && master.name && safeImage(master.avatar));
const masterAvatar = (master, size, eager = true) => `<img src="${escape(safeImage(master.avatar))}" alt="" width="${size}" height="${size}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
// 마스터마다 CSS 가 고유 포인트 색을 고른다. 키는 위 필터에서 영문자만 통과한다.
const masterAttr = master => master ? ` data-master="${master.key}"` : '';

// 권위는 꾸민 이력이 아니라 무엇을 근거로 읽고, 무엇을 맡는지에서 나온다(상품 페이지 소개장과 같은 행).
function renderMasters(masters, eager = true) {
  if (!masters.length) return '';
  const pair = masters.length === 2;
  const row = (label, text, className = '') => text ? `<div${className ? ` class="${className}"` : ''}><dt>${label}</dt><dd>${escape(text)}</dd></div>` : '';
  return `<section class="craftedMasters${pair ? ' craftedMastersPair' : ''}"><p class="craftedMastersLead">${pair ? '두 마스터가 부를 나눠 씁니다' : '이 상담을 쓰는 마스터'}</p><ul>${masters.map(master => `<li class="craftedMaster"${masterAttr(master)}><div class="craftedMasterHead">${masterAvatar(master, 128, eager)}<div><p class="craftedMasterEpithet">${escape(master.epithet)}</p><p class="craftedMasterName"><strong>${escape(master.name)}</strong></p>${master.role ? `<p class="craftedMasterRole">${escape(master.role)}</p>` : ''}</div></div>${master.signature ? `<blockquote>${escape(master.signature)}</blockquote>` : ''}${master.basis || master.part ? `<dl class="craftedMasterDossier">${row('읽는 근거', master.basis)}${row('맡는 부분', master.part, 'craftedMasterPart')}</dl>` : ''}</li>`).join('')}</ul></section>`;
}

// 초상은 목차·산출물 뒤에만 그린다 — 첫 화면에 새로 붙는 이미지는 128px 아바타뿐이어야 한다.
const portraitSrcSet = value => {
  const entries = String(value || '').split(',').map(entry => entry.trim().split(/\s+/)).filter(entry => entry.length === 2 && safeImage(entry[0]) && /^\d+w$/.test(entry[1]));
  return entries.length ? ` srcset="${escape(entries.map(entry => `${safeImage(entry[0])} ${entry[1]}`).join(', '))}" sizes="96px"` : '';
};
function renderPrinciples(masters) {
  const notes = masters.filter(master => Array.isArray(master.principles) && master.principles.some(Boolean));
  if (!notes.length) return '';
  return `<section class="craftedPrinciples"><p class="craftedPrinciplesTitle">${notes.length === 2 ? '두 마스터가 지키는 원칙' : '마스터가 지키는 원칙'}</p><ul>${notes.map(master => `<li class="craftedPrinciple"${masterAttr(master)}>${safeImage(master.portrait) ? `<img src="${escape(safeImage(master.portrait))}"${portraitSrcSet(master.portraitSrcSet)} alt="" width="600" height="720" loading="lazy" decoding="async">` : ''}<div><p class="craftedPrincipleName"><strong>${escape(master.name)}</strong>${escape(master.epithet)}</p><ul>${master.principles.filter(Boolean).map(item => `<li>${escape(item)}</li>`).join('')}</ul></div></li>`).join('')}</ul></section>`;
}

// 같은 detail 이 이어지는 장끼리 묶는다. 묶음 소제목이 기존의 장별 보조 줄을 대신한다.
function chapterGroups(chapters) {
  const groups = [];
  chapters.forEach((chapter, index) => {
    const last = groups[groups.length - 1];
    if (last && last.detail === (chapter.detail || '') && last.master === (chapter.master || '')) last.items.push(chapter);
    else groups.push({ detail: chapter.detail || '', master: chapter.master || '', start: index + 1, items: [chapter] });
  });
  return groups;
}

/** The real report contents, as text, ahead of the illustrated pages. */
function renderChapters(detail, masters, edit = () => '') {
  const chapters = (Array.isArray(detail.chapters) ? detail.chapters : []).filter(item => item?.title);
  if (!chapters.length) return '';
  const title = `<p class="craftedChaptersTitle">${escape(detail.chaptersLabel || '받게 될 상담지 목차')}<span>${chapters.length}개</span></p>`;
  if (!masters.length && !chapters.some(item => item.gain || item.master)) return `<section class="craftedChapters">${title}<ol>${chapters.map((item, index) => `<li><strong>${escape(item.title)}</strong>${item.detail && item.detail !== chapters[index - 1]?.detail ? `<span>${escape(item.detail)}</span>` : ''}</li>`).join('')}</ol></section>`;
  const raw = chapterGroups(chapters);
  const groups = raw.map(group => {
    const master = masters.find(item => item.key === group.master);
    const chip = master ? `<span class="craftedChapterMaster">${masterAvatar(master, 24)}${escape(master.name)}</span>` : '';
    const heading = group.detail || chip ? `<p class="craftedChapterGroupTitle">${group.detail ? `<span>${escape(group.detail)}</span>` : ''}${chip}</p>` : '';
    const row = item => {
      const key = 'chapter.' + detail.id + '.' + (chapters.indexOf(item) + 1);
      return `<li><strong${edit(key + '.title')}>${escape(item.title)}</strong>${item.gain ? `<span${edit(key + '.body')}>${escape(item.gain)}</span>` : ''}</li>`;
    };
    const list = (items, start) => `<ol${start > 1 ? ` start="${start}"` : ''}>${items.map(row).join('')}</ol>`;
    // 같은 묶음이 8장 이상 이어지면(신년 "열두 달 작전표" 13장) 첫 장을 한 줄 요약으로 두고 나머지는 펼치기 안에 둔다(B4). 글은 그대로 SSR 에 남는다.
    const run = group.items.length >= 8;
    return `<div class="craftedChapterGroup"${masterAttr(master)}>${heading}${run ? `${list(group.items.slice(0, 1), group.start)}<details class="craftedChaptersMore craftedChapterRun"><summary>${escape(group.detail || '이어지는 장')} ${group.items.length - 1}개 장 펼쳐 보기</summary>${list(group.items.slice(1), group.start + 1)}</details>` : list(group.items, group.start)}</div>`;
  });
  // 긴 목차는 첫 묶음만 펼쳐 둔다. 나머지도 SSR 텍스트로 남아 검색·보조기기가 그대로 읽는다.
  const folded = chapters.length >= 28 && groups.length > 1;
  const rest = chapters.length - raw[0].items.length;
  return `<section class="craftedChapters craftedChaptersGrouped">${title}${folded ? `${groups[0]}<details class="craftedChaptersMore"><summary>나머지 ${rest}개 장 펼쳐 보기</summary>${groups.slice(1).join('')}</details>` : groups.join('')}</section>`;
}

function renderOutcomes(detail) {
  const outcomes = (Array.isArray(detail.outcomes) ? detail.outcomes : []).filter(item => item?.title && item.text);
  if (!outcomes.length) return '';
  return `<section class="craftedOutcomes"><p class="craftedOutcomesTitle">받고 나면 손에 남는 것</p><ul>${outcomes.map(item => `<li><strong>${escape(item.title)}</strong><p>${escape(item.text)}</p></li>`).join('')}</ul></section>`;
}

// 소개 생성기가 남긴 540w 변형이 있으면 원본(1080w)과 함께 내려, 540px 칸을 1x 로 보는 화면은 절반 크기만 받는다.
function panelSources(panel) {
  const variants = (Array.isArray(panel.variants) ? panel.variants : []).filter(variant => safeImage(variant?.src) && Number(variant.width) > 0);
  if (!variants.length) return '';
  const srcset = [...variants.map(variant => `${safeImage(variant.src)} ${Number(variant.width)}w`), `${safeImage(panel.src)} ${Number(panel.width) || 1080}w`].join(', ');
  return ` srcset="${escape(srcset)}" sizes="(max-width: 560px) 100vw, 540px"`;
}

// 꿀꿀 상세 틀 ⑧(2026-12-07 Phase 4): 신뢰 문장(설계는 명리학자, 글은 AI)과 AI 생성·예시 고지를 한 자리에서만 그린다.
const craftedNotice = detail => {
  const notice = currentFreeCraftedNotice(detail);
  return detail.trustLine ? `<div class="craftedDetailNotice"><p class="craftedDetailTrust">${escape(detail.trustLine)}</p><p>${escape(notice)}</p></div>` : `<p class="craftedDetailNotice">${escape(notice)}</p>`;
};
const uniqueTexts = list => [...new Set(list.map(text => String(text || '').trim()).filter(Boolean))];
function renderNoticeBundle(detail, crafted, heading) {
  const notices = uniqueTexts(crafted.map(item => currentFreeCraftedNotice(item)));
  const cautions = uniqueTexts(detail.journey?.trustNotes || []);
  if (!detail.trustLine && !notices.length && !cautions.length) return '';
  const body = `${notices.map(text => `<p>${escape(text)}</p>`).join('')}${cautions.length ? `<ul class="featureDetailItems">${cautions.map(note => `<li>${escape(note)}</li>`).join('')}</ul>` : ''}`;
  // 시트 3화면(Phase 4): 신뢰 문장이 'AI가 쓴다'를 이미 밝히므로 그 한 줄만 펼쳐 두고, 같은 AI 생성·예시 고지와 유의할 점은 지우지 않고 접는다.
  const rest = detail.trustLine && body ? `<details class="featureDetailNoticeMore"><summary>AI 생성 안내와 유의할 점 펼쳐 보기</summary>${body}</details>` : body;
  return `<section class="featureDetailPanel featureDetailNotice" data-purchase-stage="trust" aria-label="이용 전 알아 둘 점"><${heading}>이용 전 알아 둘 점</${heading}>${detail.trustLine ? `<p class="featureDetailTrustLine">${escape(detail.trustLine)}</p>` : ''}${rest}</section>`;
}

/** Keep the full essay available as text, without duplicate image-alt narration. */
export function renderCraftedDetail(detail, { eager = true, notice = true, edit } = {}) {
  if (detail.layout === 'editorial') return renderEditorialDetail(detail, { eager, notice, edit });
  const basic = renderBasicFortuneDetail(detail);
  if (basic) {
    const notice = isFreeFortuneFeatureKey(detail.featureKey) ? currentFreeCraftedNotice(detail).trim() : '';
    if (!notice) return basic;
    return basic + '<details class="craftedDetailTranscript"><summary>이 풀이에서 제공하는 범위</summary><p>' + escape(notice) + '</p></details>';
  }
  const panels = craftedPanels(detail);
  if (!panels.length) return '';
  const masters = craftedMasters(detail);
  return `<div class="craftedDetail">${renderMasters(masters)}${renderChapters(detail, masters, edit)}${renderOutcomes(detail)}${renderPrinciples(masters)}<div${panels.some(panel => panel.textBelowImage || asText(panel)) ? '' : ' aria-hidden="true"'}>${panels.map((panel, index) => panel.currentFreeAccess ? currentAccessCard(panel) : panel.textCard ? textCard(panel) : `<img src="${escape(safeImage(panel.src))}"${panelSources(panel)} alt="${panel.textBelowImage ? escape(panel.alt || panel.title) : ''}" width="${Number(panel.width) || 1080}" height="${Number(panel.height) || 1440}" loading="${index || !eager ? 'lazy' : 'eager'}" decoding="async"${index || !eager ? '' : ' fetchpriority="high" data-lcp-candidate="1"'}>${panel.textBelowImage ? `<section class="craftedCoverCopy"><h3>${escape(panel.title)}</h3><p>${escape(transcriptBody(panel))}</p></section>` : ''}`).join('')}</div>${notice ? craftedNotice(detail) : ''}<details class="craftedDetailTranscript"><summary>상세 안내를 글로 읽기</summary>${panels.map(panel => `<section><h3>${escape(panel.title)}</h3><p>${escape(transcriptBody(panel))}</p></section>`).join('')}</details></div>`;
}

/** Text stays readable when artwork fails; only opted-in products use this layout. */
const EDITORIAL_ROLES = { 'editorial-2': 'basis', approach: 'basis', 'editorial-3': 'receives', scope: 'receives', 'editorial-4': 'example', takeaway: 'example', 'editorial-5': 'prepare', prepare: 'prepare' };
function renderEditorialDetail(detail, { eager, notice = true, edit }) {
  const panels = craftedPanels(detail);
  if (!panels.length) return '';
  const masters = craftedMasters(detail);
  const art = (panel, first = false) => panel.currentFreeAccess ? '' : `<img src="${escape(safeImage(panel.src))}"${panelSources(panel)} alt="${escape(panel.alt || '')}" width="${Number(panel.width) || 1536}" height="${Number(panel.height) || 1024}" loading="${first && eager ? 'eager' : 'lazy'}" decoding="async"${first && eager ? ' fetchpriority="high" data-lcp-candidate="1"' : ''}>`;
  const [hero, ...sections] = panels;
  const introduction = masters.length ? `<section class="craftedEditorialMasters"><h3>이 상담을 읽어 주는 마스터</h3><ul>${masters.map(master => `<li class="craftedMaster"${masterAttr(master)}><div class="craftedEditorialMasterHead">${masterAvatar(master, 64, false)}<div><strong>${escape(master.name)}</strong><p>${escape(master.role || master.part)}</p></div></div><p class="craftedEditorialMasterVoice">${escape(master.signature)}</p>${master.basis || master.part ? `<details class="craftedEditorialMasterNotes"><summary>${escape(master.name)}의 풀이 방식</summary><dl class="craftedMasterDossier"><div><dt>읽는 근거</dt><dd>${escape(master.basis)}</dd></div><div class="craftedMasterPart"><dt>맡는 부분</dt><dd>${escape(master.part)}</dd></div></dl></details>` : ''}</li>`).join('')}</ul></section>` : '';
  const section = panel => panel.currentFreeAccess ? currentAccessCard(panel) : `<section class="craftedEditorialSection"${panel.sampleKind ? ' data-example-kind="' + escape(panel.sampleKind) + '"' : ''}>${panel.showImage ? art(panel) : ''}<h3>${escape(panel.title)}</h3><p>${escape(panel.text)}</p></section>`;
  const role = panel => panel.sampleKind ? 'example' : EDITORIAL_ROLES[panel.id] || 'receives';
  const part = name => sections.filter(panel => role(panel) === name).map(section).join('');
  // 꿀꿀 상세 틀(2026-12-07 Phase 4): ① 표지 → ③ 받는 것(내용·목차·산출물) → ④ 예시 → ⑤ 근거(풀이 방식·마스터·원칙) → ② 시작 방법 → ⑧ 고지 한 묶음.
  return `<article class="craftedDetail craftedEditorial"${sections.some(panel => panel.sampleKind) ? ` data-consultation-item="${escape(detail.featureKey || detail.id)}"` : ''}><header>${hero.currentFreeAccess ? currentAccessCard(hero) : art(hero, true)}<div class="craftedEditorialCopy"${hero.currentFreeAccess ? ' hidden' : ''}><h3>${escape(hero.title)}</h3><p>${escape(hero.text)}</p></div></header>${part('receives')}${renderChapters(detail, masters, edit)}${renderOutcomes(detail)}${part('example')}${part('basis')}${introduction}${renderPrinciples(masters)}${part('prepare')}${notice ? craftedNotice(detail) : ''}</article>`;
}

export function revealCraftedTranscript(event) {
  if (event.target?.tagName !== 'IMG') return;
  const transcript = event.target.closest('.craftedDetail')?.querySelector('.craftedDetailTranscript');
  if (transcript) transcript.open = true;
}

export async function loadInlineCraftedDetail(detail, fetcher = fetch) {
  if (!detail?.inlineAliases || !detail.craftedManifest) return detail;
  if (!/^\/feature-details\/crafted\/[a-z0-9-]+\/manifest\.json$/.test(detail.craftedManifest)) throw new Error('INVALID_CRAFTED_DETAIL');
  const response = await fetcher(detail.craftedManifest);
  if (!response.ok) throw new Error('CRAFTED_DETAIL_UNAVAILABLE');
  return { ...detail, crafted: [await response.json()] };
}

function renderStory(story, heading) {
  if (!story?.title || !story.text) return '';
  const art = safeImage(story.image);
  return `<section class="fortuneStory">${art ? `<img src="${escape(art)}" alt="${escape(story.alt)}" width="960" height="540" loading="lazy" decoding="async">` : ''}<div><${heading}>${escape(story.title)}</${heading}><p>${escape(story.text)}</p></div></section>`;
}

function renderFounder(founder, heading) {
  if (!founder?.credential || !founder.method) return '';
  return `<section class="featureDetailPanel fortuneFounder" data-purchase-stage="trust"><${heading}>${escape(founder.credential)}</${heading}><p class="fortuneFounderMethod">${escape(founder.method)}</p><a href="/yeongnyangi/#founder-records">네오 1:1 상담 실제 후기 보기</a><p class="fortuneSampleNote">사람에게 받은 1:1 상담·강의의 후기입니다. 이 상품의 AI 결과 이용 후기와는 구분해 읽어주세요.</p><a href="/about/#author">상담사 네오 소개</a></section>`;
}

function renderContents(detail, heading, edit = () => '') {
  if (!detail.contents?.length) return '';
  return `<section class="featureDetailPanel fortuneContents" data-purchase-stage="consideration"><${heading}>당신이 받게 될 결과</${heading}><ol>${detail.contents.map((item, i) => `<li><span aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><div><strong${edit('topic.' + (i + 1) + '.title')}>${escape(item.title)}</strong>${item.detail ? `<p${edit('topic.' + (i + 1) + '.body')}>${escape(item.detail)}</p>` : ''}</div></li>`).join('')}</ol></section>`;
}

function renderSample(detail, heading) {
  const sample = detail.sample;
  if (!sample?.text) return '';
  return `<section class="featureDetailPanel fortuneSample" data-purchase-stage="interest"><${heading}>결과 미리보기</${heading}><p class="fortuneSampleNote">${escape(sample.note || '풀이 형식을 보여주는 예시입니다. 실제 내용은 입력한 정보에 따라 달라집니다.')}</p><div class="fortuneSamplePage"><p class="fortuneSampleTitle">${escape(sample.title)}</p>${sample.evidence?.length ? `<ul class="fortuneEvidence">${sample.evidence.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}<p>${escape(sample.text)}</p>${sample.action ? `<div class="fortuneSampleAction"><strong>오늘의 작은 선택</strong><p>${escape(sample.action)}</p></div>` : ''}</div></section>`;
}

function craftedMeta(item) {
  const priceLabel = isFreeFortuneFeatureKey(item.featureKey) ? '무료' : won(item.priceKRW);
  if (item.layout === 'editorial') return [item.chapters?.length ? `목차 ${item.chapters.length}개` : '', '마스터 소개 · 풀이 안내', priceLabel].filter(Boolean).join(' · ');
  return [item.chapters?.length ? `목차 ${item.chapters.length}개` : '', `그림 안내 ${craftedPanels(item).length}장`, priceLabel].filter(Boolean).join(' · ');
}

/** One product card per edition; a single edition stays open because it is the whole page. */
function renderCraftedEditions(items, heading, sharedBadge, notice = true, edit) {
  if (items.length === 1) return `<section class="featureDetailPanel craftedEditions" data-purchase-stage="interest"><${heading}>상담 구성 한눈에 보기</${heading}><p class="craftedEditionsLead">${escape(craftedMeta(items[0]))}</p><div class="craftedEdition" data-crafted-card>${renderCraftedDetail(items[0], { eager: false, notice, edit })}</div></section>`;
  const prefix = items.every(item => String(item.title || '').includes(' · ')) ? String(items[0].title).split(' · ')[0] + ' · ' : '';
  const shared = prefix && items.every(item => item.title.startsWith(prefix));
  const cards = items.map(item => {
    const cover = craftedPanels(item)[0];
    // 72px 표지에 1080×1440 원본 대신 생성기의 144px 썸네일(2x)을 쓴다. 없으면 첫 그림 그대로.
    const thumb = safeImage(item.cover?.src) && Number(item.cover.width) > 0 ? item.cover : cover;
    const badge = item.badge && item.badge !== sharedBadge ? `<span class="craftedCardBadge">${escape(item.badge)}</span>` : '';
    return `<details class="craftedEdition" data-crafted-card><summary>${asText(cover) ? '' : `<img class="craftedCardCover" src="${escape(safeImage(thumb.src))}" alt="" width="${Number(thumb.width) || 1080}" height="${Number(thumb.height) || 1440}" loading="lazy" decoding="async">`}<span class="craftedCardText"><strong>${escape(item.cardTitle || (shared ? item.title.slice(prefix.length) : item.title))}</strong><span class="craftedCardHook">${escape(item.hook || cover.title)}</span><span class="craftedCardMeta">${escape(craftedMeta(item))}</span>${badge}</span>${chevron}</summary><div class="craftedEditionBody">${renderCraftedDetail(item, { eager: false, notice, edit })}</div></details>`;
  }).join('');
  return `<section class="featureDetailPanel craftedEditions" data-purchase-stage="interest"><${heading}>${items.length}가지 상담 중에서 골라 보세요</${heading}><p class="craftedEditionsLead">상담을 펼치면 실제 목차와 그림 안내를 차례로 볼 수 있어요.</p>${cards}</section>`;
}

export function renderFeatureDetailPanels(detail, { headingLevel = 3, conversionPrompt = false, startPriceLabel, summary = false, liveCopy = summary, introOnly = false, liveCta = true, edition } = {}) {
  if (!detail || detail.verification !== 'verified') return '';
  const live = (field, type = 'copy') => liveCopy && /^[a-z0-9-]+$/.test(detail.slug || '') ? ` data-cd-${type}="service.${detail.slug}.${field}"` : '';
  // Only a verified /features/ detail receives scoped editorial keys. Popups keep
  // their existing service.* keys, layout and account-aware calls to action.
  const standalone = edition && !summary && headingLevel === 2;
  const keys = new Set(standalone ? ['focus', 'approach', ...edition.editable] : []);
  const edit = key => liveCopy && keys.has(key) && /^[a-z0-9-]+$/.test(detail.slug) && /^[a-z0-9.-]+$/.test(key)
    ? ' data-cd-copy="detail.feature.' + detail.slug + '.' + key + '"' : '';
  const freeDetail = isFreeFortuneFeatureKey(detail.featureKey);
  const freeOnly = freeDetail && (detail.priceOptions || []).every(option => isFreeFortuneFeatureKey(option.featureKey) || (!option.featureKey && detail.priceOptions.length === 1));
  const priceOptions = detail.priceOptions?.length ? '<section class="featureDetailPanel fortunePriceOptions" aria-label="이용 가격">' + (detail.freeEntry ? '<p>기본 탐색은 무료입니다. 심화 리딩은 아래에서 선택할 수 있어요.</p>' : '') + '<dl>' + detail.priceOptions.map(option => '<div><dt>' + escape(option.label) + '</dt><dd>' + (isFreeFortuneFeatureKey(option.featureKey) || (freeOnly && detail.priceOptions.length === 1 && !option.featureKey) ? '무료' : won(option.amountKRW)) + '</dd></div>').join('') + '</dl></section>' : '';
  const heading = headingLevel === 2 ? 'h2' : 'h3';
  const hero = safeImage(detail.image);
  const variants = hero ? (detail.heroVariants || []).filter(item => safeImage(item.src) && Number(item.width) > 0) : [];
  const srcset = variants.map(item => `${escape(safeImage(item.src))} ${item.width}w`).join(', ');
  const journey = detail.journey || {};
  const questions = [...new Set((journey.questions || []).filter(Boolean))];
  const hook = detail.headline || questions[0];
  const prompt = !introOnly && conversionPrompt ? '<button type="button" class="featureDetailConversion" data-feature-conversion-request>가격·이용 방법 확인하기</button>' : '';
  const heroActionHtml = !introOnly && startPriceLabel !== undefined && /^\/(?!\/)/.test(detail.href || '') ? `<div class="fortuneAction"><p>${escape(freeOnly ? '무료 계산형 콘텐츠 · AI 생성 상담 별도' : startPriceLabel)}</p><a${!liveCta || /무료|이용권|결제|월정석|[0-9]원/.test(detail.ctaLabel) ? '' : live('cta')} href="${escape(detail.href)}">${escape(detail.ctaLabel)}</a></div>` : '';
  const method = detail.method ? `<section class="featureDetailPanel fortuneMethod"><${heading}>${escape(detail.method.title)}</${heading}><p>${escape(detail.method.text)}</p>${detail.method.inputs?.length ? `<ul class="fortuneEvidence">${detail.method.inputs.map(value => `<li>${escape(value)}</li>`).join('')}</ul>` : ''}</section>` : '';
  const questionList = questions.length ? `<section class="featureDetailPanel fortuneQuestions"><${heading}>이런 고민을 하고 있다면</${heading}><ul class="featureDetailQuestions">${questions.slice(0, 3).map(question => `<li>${escape(question)}</li>`).join('')}</ul></section>` : '';
  const benefits = detail.benefits?.length ? `<section class="featureDetailPanel fortuneBenefits"><${heading}>이 운세에서 알 수 있어요</${heading}><ul>${detail.benefits.slice(0, 6).map(item => `<li>${escape(item)}</li>`).join('')}</ul></section>` : '';
  const theme = themeNames.has(detail.theme) ? detail.theme : 'navy';
  const material = ['book', 'letter'].includes(detail.material) ? detail.material : '';
  const portrait = material && hero ? `<figure class="fortuneObject" aria-label="${escape(detail.imageAlt)}"><img${live('image', 'image')} src="${escape(hero)}"${srcset ? ` srcset="${srcset}" sizes="(max-width: 699px) 190px, 280px"` : ''} width="${Number(detail.imageWidth) || 900}" height="${Number(detail.imageHeight) || 1200}" alt="" decoding="async" fetchpriority="high"><figcaption${live('title')}>${escape(detail.title)}</figcaption></figure>` : '';
  const related = !freeDetail && (normalizeFreeFortuneFeatureKey(detail.featureKey) || detail.accessType !== 'free') && detail.related?.length ? `<section class="featureDetailPanel fortuneRelated"><${heading}>이 이야기가 궁금했다면</${heading}><div>${detail.related.slice(0, 4).filter(item => /^[a-z0-9-]+$/.test(item.slug)).map(item => `<a href="/features/${escape(item.slug)}/">${safeImage(item.image) ? `<img src="${escape(safeImage(item.image))}" alt="" width="320" height="180" loading="lazy" decoding="async">` : ''}<strong>${escape(item.title)}</strong><p>${escape(item.hook)}</p></a>`).join('')}</div></section>` : '';
  const trust = journey.trustNotes?.length ? `<section class="featureDetailPanel featureDetailBody" data-purchase-stage="trust"><${heading}>해석을 읽기 전에</${heading}><ul class="featureDetailItems">${journey.trustNotes.map(note => `<li>${escape(note)}</li>`).join('')}</ul></section>` : '';
  const share = conversionPrompt && !detail.inlineAliases ? `<section class="featureDetailPanel featureDetailBody" data-purchase-stage="advocacy" data-feature-share-section><${heading}>이 이야기가 떠오르는 사람이 있나요?</${heading}><p>함께 궁금했던 질문이라면 이 기능을 소개해 보세요. 개인 결과 대신, 지금 보고 있는 기능 소개가 전달됩니다.</p><div class="featureDetailShareActions"><button type="button" data-feature-share="native">이 기능 소개 공유하기</button><button type="button" data-feature-share="copy">소개 링크 복사</button><button type="button" data-feature-share="site">CODE DESTINY 소개하기</button></div><input hidden readonly aria-label="공유할 소개 링크"><p role="status" aria-live="polite"></p></section>` : '';
  const faq = journey.faq?.length ? `<section class="featureDetailPanel featureDetailBody" data-purchase-stage="consideration"><${heading}>시작 전에 궁금한 점</${heading}>${journey.faq.map((item, i) => `<details class="featureDetailFaq"><summary${edit('faq.' + (i + 1) + '.question')}>${escape(item.q)}</summary><p${edit('faq.' + (i + 1) + '.answer')}>${escape(item.a)}</p></details>`).join('')}</section>` : '';
  // 요약형(상세 시트, 결정 5): 한 줄 가치·가격·CTA(머리) → 받는 것 3~5개 → 예시 1개 → 전달 약속을 390px 세 화면 안에 두고,
  // 목차·구성·자주 묻는 질문은 지우지 않고 "더 보기" 안으로 접는다. 기본 출력(서비스 소개 페이지·/features/)은 그대로다.
  const paidDetail = !freeDetail && detail.accessType !== 'free';
  const receives = (detail.benefits?.length ? detail.benefits : (detail.contents || []).map(item => item.title)).filter(Boolean).slice(0, 5);
  const receipt = detail.receipt || {};
  const receiptText = [receipt.text, receipt.records && !/다시/.test(receipt.text || '') ? '완성된 결과는 꿀꿀운세 보관함에서 다시 열 수 있어요.' : ''].filter(Boolean).join(' ');
  const receiptLine = paidReceipt => paidReceipt && (receipt.chapters || receiptText) ? `<p class="featureDetailReceipt">${receipt.chapters ? `<strong>목차 ${escape(receipt.chapters)}장</strong>${receiptText ? ' · ' : ''}` : ''}${escape(receiptText)}</p>` : '';
  const summaryBenefits = receives.length || receiptLine(paidDetail) ? `<section class="featureDetailPanel fortuneBenefits"><${heading}>이 운세에서 알 수 있어요</${heading}>${receives.length ? `<ul>${receives.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}${receiptLine(paidDetail)}</section>` : '';
  const basis = paidDetail && detail.basis ? `<section class="featureDetailPanel featureDetailBasis"><${heading}>어떤 근거로 풀이하나요</${heading}><p>${escape(detail.basis)}</p></section>` : '';
  const promise = paidDetail ? `<section class="featureDetailPanel featureDetailPromise" aria-label="결과 전달 약속"><p>${escape(PAID_DELIVERY_PROMISE)}</p></section>` : '';
  const more = inner => inner ? `<details class="featureDetailMore" data-detail-more><summary>목차·구성·자주 묻는 질문 더 보기</summary>${inner}</details>` : '';
  const crafted = (detail.crafted || []).filter(item => craftedPanels(item).length);
  const noticeBundle = paidDetail ? renderNoticeBundle(detail, crafted, heading) : '';
  // The standalone page starts with one situation the reader can recognize.
  // Never manufacture report chapters from marketing bullets or a new price.
  function fullIntroduction(cover, editions = '') {
    const sample = detail.consultationGuide
      ? renderConsultationSampleGuide(detail.consultationGuide, { headingLevel: 2 })
      : renderSample(detail, heading);
    const contents = crafted.some(card => card.chapters?.length) ? '' : renderContents(detail, heading, edit);
    const extras = questionList + method + renderStory(detail.storySections?.[0], heading) + renderStory(detail.storySections?.[1], heading);
    const more = extras ? `<details class="featureReadMore"><summary>어떤 고민에 어울리나요?</summary>${extras}</details>` : '';
    const groups = [
      ['reading', sample ? '결과 예시' : '읽는 방법', sample],
      ['scope', '살펴볼 내용', benefits + contents],
      ['options', '이용 조건', priceOptions],
      ['editions', crafted.length > 1 ? '상담 비교' : '상담 구성', editions],
      ['method', '풀이 방법', renderFounder(detail.founder, heading) + more + trust],
      ['faq', '자주 묻는 질문', faq],
    ].filter(([, , html]) => html);
    const menu = groups.length > 1 ? '<nav class="featureChapterNav" aria-label="상세 안내 바로가기">' +
      groups.map(([key, label]) => `<a href="#feature-${key}">${label}</a>`).join('') + '</nav>' : '';
    const scene = `<section class="featureScene"><h2${edit('focus')}>${escape(edition.focus)}</h2><p${edit('approach')}>${escape(edition.approach)}</p></section>`;
    const body = groups.map(([key, , html]) => `<div class="featureChapter" id="feature-${key}">${html}</div>`).join('');
    return `<article class="featureVisualDetail" data-fortune-theme="${theme}"${material ? ` data-fortune-material="${material}"` : ''}${editions ? ' data-crafted-introduction' : ''}>${cover}${menu}${scene}${body}${related}${share}</article>`;
  }
  if (crafted.length) {
    const sharedBadge = crafted.every(item => item.badge && item.badge === crafted[0].badge) ? crafted[0].badge : '';
    const art = portrait || (hero ? `<img class="craftedHeroArt"${live('image', 'image')} src="${escape(hero)}"${srcset ? ` srcset="${srcset}" sizes="(max-width: 699px) 100vw, 880px"` : ''} width="${Number(detail.imageWidth) || 960}" height="${Number(detail.imageHeight) || 540}" alt="${escape(detail.imageAlt || `${detail.title}의 이야기를 담은 일러스트`)}" loading="eager" decoding="async" fetchpriority="high" data-lcp-candidate="1">` : '');
    const badge = sharedBadge ? `<p class="craftedBadge"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M5 5h14v10H10l-4 4v-4H5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>${escape(sharedBadge)}</p>` : '';
    const craftedHero = `<header class="featureDetailPanel featureDetailHero craftedHero" data-purchase-stage="awareness">${art}<div class="featureDetailBody">${material ? '' : `<p class="fortuneCategory">${escape(detail.category || detail.title)}</p>`}<${heading}${live('headline')}>${escape(hook || detail.title)}</${heading}>${detail.description ? `<p data-cms-record="description"${live('description')}>${escape(detail.description)}</p>` : ''}${detail.edition ? `<p class="fortuneEdition">${escape(detail.edition)}</p>` : ''}${badge}<div data-fortune-hero-action>${heroActionHtml || prompt}</div></div></header>`;
    if (introOnly) return `<article class="featureVisualDetail" data-fortune-theme="${theme}"${material ? ` data-fortune-material="${material}"` : ''} data-crafted-introduction>${craftedHero}</article>`;
    if (standalone) return fullIntroduction(craftedHero, renderCraftedEditions(crafted, heading, sharedBadge, true, edit));
    if (summary) return `<article class="featureVisualDetail" data-fortune-theme="${theme}"${material ? ` data-fortune-material="${material}"` : ''} data-crafted-introduction data-detail-summary>${craftedHero}${priceOptions}${summaryBenefits}${detail.consultationGuide ? renderConsultationSampleGuide(detail.consultationGuide, {headingLevel: Number(heading.slice(1)), part: 'lead'}) : renderSample(detail, heading)}${basis}${promise}${noticeBundle}${more((detail.consultationGuide ? renderConsultationSampleGuide(detail.consultationGuide, {headingLevel: Number(heading.slice(1)), part: 'rest'}) : '') + renderCraftedEditions(crafted, heading, sharedBadge, !noticeBundle) + faq + (paidDetail ? share : ''))}${paidDetail ? '' : share}</article>`;
    return `<article class="featureVisualDetail" data-fortune-theme="${theme}"${material ? ` data-fortune-material="${material}"` : ''} data-crafted-introduction>${craftedHero}${detail.consultationGuide ? renderConsultationSampleGuide(detail.consultationGuide, {headingLevel: Number(heading.slice(1))}) : ""}${renderCraftedEditions(crafted, heading, sharedBadge)}${detail.consultationGuide ? "" : renderSample(detail, heading)}${priceOptions}${benefits}${faq}${share}</article>`;
  }
  const plainHero = `<header data-purchase-stage="awareness" class="featureDetailPanel featureDetailHero">${portrait || (hero ? `<img class="featureDetailArt"${live('image', 'image')} src="${escape(hero)}"${srcset ? ` srcset="${srcset}" sizes="(max-width: 699px) 100vw, 720px"` : ''} width="${Number(detail.imageWidth) || 960}" height="${Number(detail.imageHeight) || 540}" alt="${escape(detail.imageAlt || `${detail.title}의 이야기를 담은 일러스트`)}" loading="eager" decoding="async" fetchpriority="high">` : '')}<div class="featureDetailBody">${material ? '' : `<p class="fortuneCategory">${escape(detail.category || detail.title)}</p>`}<${heading}${live('headline')}>${escape(hook)}</${heading}><p data-cms-record="description"${live('description')}>${escape(detail.description)}</p>${detail.edition ? `<p class="fortuneEdition">${escape(detail.edition)}</p>` : ''}<div data-fortune-hero-action>${heroActionHtml || prompt}</div></div></header>`;
  if (introOnly) return `<article class="featureVisualDetail" data-fortune-theme="${theme}"${material ? ` data-fortune-material="${material}"` : ''}>${plainHero}</article>`;
  if (standalone) return fullIntroduction(plainHero);
  if (summary) return `<article class="featureVisualDetail" data-fortune-theme="${theme}"${material ? ` data-fortune-material="${material}"` : ''} data-detail-summary>${plainHero}${priceOptions}${summaryBenefits}${detail.consultationGuide ? renderConsultationSampleGuide(detail.consultationGuide, {headingLevel: Number(heading.slice(1)), part: 'lead'}) : renderSample(detail, heading)}${basis}${promise}${noticeBundle}${more((detail.consultationGuide ? renderConsultationSampleGuide(detail.consultationGuide, {headingLevel: Number(heading.slice(1)), part: 'rest'}) : '') + renderContents(detail, heading) + renderFounder(detail.founder, heading) + questionList + method + renderStory(detail.storySections?.[0], heading) + renderStory(detail.storySections?.[1], heading) + (noticeBundle ? '' : trust) + faq + related + (paidDetail ? share : ''))}${paidDetail ? '' : share}</article>`;
  return `<article class="featureVisualDetail" data-fortune-theme="${theme}"${material ? ` data-fortune-material="${material}"` : ''}>${plainHero}${detail.consultationGuide ? renderConsultationSampleGuide(detail.consultationGuide, {headingLevel: Number(heading.slice(1))}) : renderSample(detail, heading)}${priceOptions}${benefits}${renderContents(detail, heading)}${renderFounder(detail.founder, heading)}${questionList}${method}${renderStory(detail.storySections?.[0], heading)}${renderStory(detail.storySections?.[1], heading)}${trust}${faq}${related}${share}</article>`;
}

let catalogPromise;
const pending = new Map();
export async function loadFeatureDetail(keys, fetcher = fetch) {
  if (!catalogPromise) catalogPromise = fetcher('/feature-details/catalog.json').then(response => {
    if (!response.ok) throw new Error('DETAIL_CATALOG_UNAVAILABLE');
    return response.json();
  }).catch(error => { catalogPromise = undefined; throw error; });
  const catalog = await catalogPromise;
  let entry;
  for (const key of keys.filter(Boolean)) {
    entry = catalog.find(item => item.slug === key || item.aliases.includes(key));
    if (entry) break;
  }
  if (!entry) return null;
  if (!/^[a-z0-9-]+$/.test(entry.slug)) throw new Error('INVALID_DETAIL');
  if (!pending.has(entry.slug)) pending.set(entry.slug, fetcher(`/feature-details/${entry.slug}.json`).then(response => {
    if (!response.ok) throw new Error('DETAIL_UNAVAILABLE');
    return response.json();
  }).then(detail => {
    if (detail.verification !== 'verified') throw new Error('DETAIL_NOT_VERIFIED');
    return detail;
  }).catch(error => { pending.delete(entry.slug); throw error; }));
  return pending.get(entry.slug);
}

// 상세 시트를 여는 순간에 catalog → detail 요청을 새로 시작하면 첫 화면이 한 번 더 비어 보인다.
// 호출부는 사용자의 pointerdown/focus에서만 이 함수를 써서, 목록을 훑는 동안 모든 상품을 받지 않는다.
export function preloadFeatureDetail(keys) {
  return loadFeatureDetail(keys).catch(() => null);
}
