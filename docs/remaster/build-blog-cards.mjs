// Build offline previews and paste-ready fragments from the same artwork and link definitions.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {zipSync} from 'fflate';
import {consultationWebtoons} from '../../lib/brand/consultation-webtoons.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const output = path.resolve(process.argv[2] || path.join(repo, '.tmp/grand-remaster-evidence/marketing/blog-cards'));
const site = 'https://code-destiny.com';
const platforms = {wordpress: '워드프레스', tistory: '티스토리'};

function panel(story, number) {
  const cut = consultationWebtoons[story].cuts[number - 1];
  return {src: cut.src + '-' + cut.fallback + '.webp', alt: cut.alt};
}

const cards = [
  {
    id: 'monthly', topic: '일간별 월간 운세', route: '/saju/monthly/2026-09/',
    image: {src: '/images/entry-webtoon/imagine-calendar-720.webp', alt: '노을 진 창가의 찻상 옆에 빈 달력이 걸려 있다'},
    title: '2026년 9월, 내 일간으로 다시 읽기', button: '9월의 일간별 풀이 보기',
    wordpress: '태어난 날의 천간을 일간이라고 해요. 갑목부터 계수까지, 같은 정유월을 열 가지 일간이 어떻게 다르게 읽는지 2026년 9월 사례를 살펴보세요.',
    tistory: '천간의 특징을 배웠다면 내 일간 하나를 골라 보세요. 2026년 9월 사례에서 백로를 경계로 달라진 계절을 어떻게 해석했는지 읽을 수 있어요.',
  },
  {
    id: 'new-year', topic: '정미년 신년운세', route: '/fortune/2027/', image: panel('new-year', 2),
    title: '2027 정미년, 내 띠의 한 해', button: '내 띠의 2027년 흐름 보기',
    wordpress: '정미년 이야기를 내 계획에 비춰보고 싶다면 태어난 띠부터 골라 보세요. 같은 띠에서도 태어난 해에 따라 달라지는 풀이와 월별 흐름을 함께 살펴볼 수 있어요.',
    tistory: '정미의 ‘미’는 열두 지지 가운데 하나예요. 내 띠의 지지와 어떤 관계를 맺는지 보고, 한 해 동안 점검하고 싶은 일 하나를 골라 보세요.',
  },
  {
    id: 'ten-gods', topic: '명리학 전문 칼럼', route: '/saju/ten-gods/', image: panel('neo', 7),
    title: '비견과 정관, 누구를 기준으로 읽을까', button: '십성 해석 가이드 읽기',
    wordpress: '십성은 일간과 다른 글자의 관계에 붙인 열 가지 이름이에요. 낯선 용어를 일할 때의 역할, 책임을 나누는 방식과 연결해 읽어 보세요.',
    tistory: '오행의 이름을 아는 것에서 한 걸음 더 가 볼까요? 내 일간을 기준으로 다른 글자가 어떤 역할을 맡는지, 십성 풀이의 순서를 따라가 보세요.',
  },
  {
    id: 'recipes', topic: '오행별 요리 레시피', route: '/recipes/',
    image: {src: '/images/five-elements/recipe-entry-2d.webp', alt: '연꽃과 요리사 모자를 쓴 꽃돼지 연이가 다섯 가지 요리 앞에서 나무 주걱을 들고 있다'},
    title: '오행의 다섯 맛으로 고르는 한 끼', button: '먹고 싶은 맛으로 요리 고르기',
    wordpress: '오늘은 상큼한 맛이 좋을까요, 고소한 한 그릇이 좋을까요? 마음이 가는 메뉴를 골라 연이와 영냥이의 요리 웹툰에서 재료와 조리 순서를 확인해 보세요.',
    tistory: '목의 신맛과 토의 단맛처럼 오행에는 전통적으로 짝지은 맛이 있어요. 마음에 드는 맛 하나를 골라 부엌에서 만들어 볼 메뉴로 이어 보세요.',
  },
  {
    id: 'ziwei', topic: '자미두수', route: '/ziwei/chart/', image: panel('ziwei', 2),
    title: '열두 궁 가운데 어디부터 볼까', button: '내 자미두수 명반 열기',
    wordpress: '자미두수의 명반은 삶의 여러 주제를 열두 궁에 펼쳐 놓은 도표예요. 출생 정보로 내 명반을 열고, 지금 가장 궁금한 주제의 궁부터 읽어 보세요.',
    tistory: '일과 관계, 생활을 한꺼번에 이해하려면 어디서 시작할지 막막해요. 자미두수 명반에서 관심 있는 궁 하나를 정하고 별의 배치를 살펴보세요.',
  },
  {
    id: 'sukuyo', topic: '숙요점 궁합', route: '/sukuyo/compatibility/', image: panel('sukuyo-compat', 2),
    title: '같은 관계, 두 사람에게 다른 거리', button: '숙요 궁합 읽는 법 보기',
    wordpress: '숙요에서는 태어난 날을 기준으로 찾는 별자리인 본명숙을 써요. 두 본명숙 사이의 거리와 방향이 관계 풀이에 어떻게 쓰이는지 예시를 따라가 보세요.',
    tistory: '한 사람은 가까워졌다고 느끼는데 다른 사람에게는 여유가 필요할 때가 있어요. 숙요의 두 본명숙을 서로의 위치에서 읽는 방법을 살펴보세요.',
  },
  {
    id: 'vedic', topic: '베다 점성술', route: '/vedic-astrology.html', image: panel('vedic', 2),
    title: '베다 차트에서 나의 출발점 찾기', button: '윤달의 베다 점성술 열기',
    wordpress: '베다 점성술에서 라그나는 태어날 때 동쪽 지평선에 올라오던 별자리예요. 윤달의 별 지도에서 이 출발점과 달이 놓인 자리를 함께 살펴보세요.',
    tistory: '인도 전통의 베다 점성술은 하늘을 읽는 고유한 기준이 있어요. 출생 정보를 준비하고, 윤달의 안내를 따라 차트를 한 칸씩 읽어 보세요.',
  },
  {
    id: 'tarot', topic: '타로', route: '/tarot/guide/', image: panel('tea', 1),
    title: '타로를 펼치기 전, 질문 한 문장', button: '타로 질문과 배열 가이드 읽기',
    wordpress: '“연락이 올까?”라는 질문에서 시작했다면 “나는 어떤 말을 건네고 싶을까?”도 적어 보세요. 질문을 고치는 법부터 카드의 자리를 연결하는 법까지 읽을 수 있어요.',
    tistory: '같은 카드도 어느 자리에 놓였는지에 따라 읽는 맥락이 달라져요. 궁금한 상황을 한 문장으로 적고, 질문과 배열을 함께 보는 방법을 살펴보세요.',
  },
  {
    id: 'dream', topic: '꿈 해몽', route: '/dream/',
    image: {src: '/images/service-introductions/dream-640.webp', alt: '달빛 아래 고래와 흰 새가 떠 있는 풍경을 그려 놓고 턱을 괸 인물'},
    title: '꿈에서 본 것과 잠에서 깬 뒤의 기분', button: '꿈의 장면과 감정 살펴보기',
    wordpress: '같은 바다를 꿈꿨어도 반가웠던 날과 두려웠던 날은 다른 이야기일 수 있어요. 기억나는 상징 하나와 아침에 남은 감정을 짝지어 보세요.',
    tistory: '깨어나자마자 생각난 물건이나 장소가 있나요? 그 장면을 먼저 적고, 전통 해몽의 상징을 최근의 일상과 함께 읽어 보세요.',
  },
  {
    id: 'created-consultation', topic: '창작 상담 사례', route: '/consultations/tea/', image: panel('tea', 9),
    title: '창작 상담 사례 · 찻잔 앞에서 멈춘 말', button: '연이의 창작 상담 이야기 읽기',
    wordpress: '“괜찮다”는 말 뒤에 다른 마음이 남은 손님이 연이의 찻집을 찾아와요. 창작 웹툰 속에서 손님이 망설이던 말을 자기 문장으로 옮기는 과정을 따라가 보세요.',
    tistory: '상담에서 무엇부터 말해야 할지 떠오르지 않을 때 읽어 보세요. 연이와 가상의 손님이 나눈 대화로, 마음에 걸린 장면을 질문으로 바꾸는 과정을 보여 줘요.',
  },
  {
    id: 'characters', topic: '캐릭터 웹툰', route: '/consultations/', image: panel('fusion', 2),
    title: '연이의 찻집과 네오의 전략실 사이', button: '마음에 맞는 상담 웹툰 고르기',
    wordpress: '위로가 필요한 날엔 연이의 찻집으로, 복잡한 선택을 정리하고 싶을 땐 네오의 전략실로 가 보세요. 상담마다 다른 안내자를 웹툰에서 먼저 만날 수 있어요.',
    tistory: '같은 고민도 누가 질문하느냐에 따라 다른 이야기가 돼요. 상담 목록에서 궁금한 주제를 골라, 그 방의 인물과 말투를 먼저 만나 보세요.',
  },
  {
    id: 'world', topic: '세계관 콘텐츠', route: '/yeongnyangi/season-1/',
    image: {src: '/assets/yeongnyangi/original/hero-800.webp', alt: '초승달과 별이 그려진 남색 모자를 쓰고 앞발로 턱을 괸 흰 고양이 영냥이'},
    title: '영냥이의 점술방, 첫 장을 열면', button: '시즌 1 프롤로그부터 만나기',
    wordpress: '초승달 모자를 눌러쓴 영냥이와 꽃돼지 연이는 어떤 세계에서 함께 지낼까요? 시즌 1의 프롤로그를 열고 두 안내자의 이야기를 첫 장부터 읽어 보세요.',
    tistory: '명리 이야기를 들려주던 고양이의 이름은 영냥이예요. 달빛 점술방에서 연이와 함께 펼치는 이야기를 프롤로그와 에피소드로 만나 보세요.',
  },
];

function escape(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function linkFor(card, platform) {
  const url = new URL(card.route, site);
  url.search = new URLSearchParams({
    utm_source: platform, utm_medium: 'referral', utm_campaign: 'moonlit-blog-guide', utm_content: card.id,
  }).toString();
  return url.href;
}

function wordpress(card, href, image) {
  const unit = 'var:preset|spacing|30';
  const padding = {top: unit, right: unit, bottom: unit, left: unit};
  const group = {style: {spacing: {padding}}, backgroundColor: 'accent-5', textColor: 'contrast', layout: {type: 'constrained'}};
  const paddingStyle = Object.keys(padding).map(side => 'padding-' + side + ':var(--wp--preset--spacing--30)').join(';');
  return `<!-- wp:group ${JSON.stringify(group)} -->
<div class="wp-block-group has-contrast-color has-accent-5-background-color has-text-color has-background" style="${paddingStyle}"><!-- wp:image {"sizeSlug":"large","linkDestination":"none"} -->
<figure class="wp-block-image size-large"><img src="${escape(image)}" alt="${escape(card.image.alt)}"/></figure>
<!-- /wp:image -->

<!-- wp:heading {"level":3} -->
<h3 class="wp-block-heading">${escape(card.title)}</h3>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>${escape(card.wordpress)}</p>
<!-- /wp:paragraph -->

<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button {"backgroundColor":"accent-3","textColor":"base"} -->
<div class="wp-block-button"><a class="wp-block-button__link has-base-color has-accent-3-background-color has-text-color has-background wp-element-button" href="${escape(href)}">${escape(card.button)}</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div>
<!-- /wp:group -->`;
}

function tistory(card, href, image) {
  return `<div style="box-sizing:border-box;max-width:645px;margin:24px auto;padding:18px;border:1px solid #ded4c6;border-radius:16px;background:#fbfaf3;color:#302637;word-break:keep-all;overflow-wrap:anywhere">
  <img src="${escape(image)}" alt="${escape(card.image.alt)}" loading="lazy" style="display:block;width:100%;height:auto;margin:0;border-radius:9px">
  <h3 style="margin:18px 0 8px;font-size:1.3em;line-height:1.4;color:#302637">${escape(card.title)}</h3>
  <p style="margin:0 0 18px;font-size:1em;line-height:1.75;color:#403749">${escape(card.tistory)}</p>
  <p style="margin:0"><a href="${escape(href)}" style="display:inline-block;box-sizing:border-box;max-width:100%;padding:12px 18px;border-radius:8px;background:#51386b;color:#fff;text-decoration:none;font-weight:700;line-height:1.4">${escape(card.button)}</a></p>
</div>`;
}

const previewStyle = `
:root{--wp--preset--spacing--30:20px;color:#302637;background:#f3efe9;font:16px/1.6 system-ui,"Malgun Gothic",sans-serif}
*{box-sizing:border-box}
body{margin:0}
header,main{width:min(1080px,100%);margin:auto;padding:25px clamp(14px,4vw,42px)}
header{padding-bottom:0}
h1{font:700 clamp(28px,5vw,48px)/1.25 Batang,serif;margin:0 0 12px}
header p{margin:0 0 18px}
button,summary{font:inherit;cursor:pointer}
.tabs{display:flex;gap:8px}
.tabs button,.copy{min-height:44px;border:1px solid #725c80;border-radius:8px;padding:7px 15px;background:#fff;color:#422f54}
.tabs button[aria-pressed=true]{background:#51386b;color:white}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 22px}
.item{min-width:0}
.item[hidden]{display:none}
.wp-block-group{background:#fbfaf3;color:#111;border-radius:12px}
.wp-block-image{margin:0}
.wp-block-image img{width:100%;height:auto;display:block}
.wp-block-heading{font:700 1.35rem/1.4 Batang,serif;margin:16px 0 7px}
.wp-block-group p{line-height:1.75;margin:0 0 16px;word-break:keep-all}
.wp-element-button{display:inline-block;max-width:100%;background:#503aa8;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;line-height:1.4;padding:12px 18px}
.tistory-preview>div{margin:0!important}
.source{margin:8px 4px 0}
.source summary{padding:5px 0;color:#51386b}
.source textarea{display:block;width:100%;height:11em;padding:10px}
.source button{margin-top:8px}
.notice{margin-left:8px}
.topic{margin:0 0 5px 2px;color:#533e68;font-size:.89rem;font-weight:700}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #894f92;outline-offset:3px}
@media(max-width:700px){
main{grid-template-columns:minmax(0,1fr)}
}
`;

function preview(items) {
  const renderItems = items.map(({card, platform, raw, local}) => `<section class="item" data-platform="${platform}"${platform === 'wordpress' ? '' : ' hidden'}>
<p class="topic">${escape(card.topic)}</p><div class="${platform}-preview">${local}</div>
<details class="source"><summary>${platforms[platform]} 삽입 코드</summary><textarea aria-label="${escape(card.title)} 삽입 코드" readonly>${escape(raw)}</textarea><button class="copy" type="button">코드 복사</button><span class="notice" role="status"></span></details></section>`).join('\n');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>달빛 예화 · 블로그 카드</title><style>${previewStyle}</style></head>
<body><header><h1>달빛 예화 블로그 카드</h1><p>글에 어울리는 카드를 골라 삽입 코드를 복사하세요. 그림은 이 파일과 함께 열리고, 각 버튼은 꿀꿀 운세의 해당 페이지로 연결됩니다.</p>
<div class="tabs" aria-label="블로그 선택"><button type="button" data-show="wordpress" aria-pressed="true">워드프레스</button><button type="button" data-show="tistory" aria-pressed="false">티스토리</button></div></header><main>${renderItems}</main>
<script>
const tabs = document.querySelectorAll('[data-show]');
for (const tab of tabs) {
  tab.onclick = () => {
    for (const option of tabs) option.setAttribute('aria-pressed', String(option === tab));
    for (const item of document.querySelectorAll('[data-platform]')) {
      item.hidden = item.dataset.platform !== tab.dataset.show;
    }
  };
}
for (const button of document.querySelectorAll('.copy')) {
  button.onclick = async () => {
    const box = button.previousElementSibling;
    const status = button.nextElementSibling;
    box.focus();
    box.select();
    status.textContent = '코드가 선택됐어요. 복사 단축키를 눌러 주세요.';
    try {
      // The archive opens directly from disk. Clipboard permissions vary for file URLs.
      if (location.protocol === 'file:' && document.execCommand('copy')) {
        status.textContent = '복사했어요.';
        return;
      }
      await navigator.clipboard.writeText(box.value);
      status.textContent = '복사했어요.';
    } catch {
      // The selected text stays available to the system copy command.
    }
  };
}
</script></body></html>`;
}

const instructions = `# 달빛 예화 블로그 카드

ZIP을 풀고 index.html을 열면 워드프레스와 티스토리의 카드 12개씩을 볼 수 있습니다. 버튼은 실제 서비스에 연결되고, 미리보기 그림은 동봉한 원화를 사용합니다.

- 워드프레스는 글 편집기의 코드 편집기에서 wordpress 폴더의 해당 HTML 조각을 붙여 넣으세요. 비주얼 편집기로 돌아오면 이미지·소제목·문단·버튼을 각각 편집할 수 있습니다. 연결 사이트는 https://ggulggulinsights.wordpress.com/ 입니다.
- 티스토리는 글쓰기 화면에서 HTML 모드로 전환한 뒤 tistory 폴더의 해당 조각을 붙여 넣으세요. 미리보기에서 휴대폰 레이아웃과 버튼을 확인하세요. 연결 블로그는 https://myblog0895.tistory.com/ 입니다.
- 워드프레스의 ‘2027년 정미년 운세’ 글에는 정미년 카드를, ‘사주·타로 상담 질문 예시’ 글에는 타로 또는 창작 상담 사례 카드를 붙일 수 있습니다. 티스토리의 ‘천간 지지’ 글(/4)에는 일간별 월간 운세와 십성 카드가 어울립니다. 다른 주제는 그에 맞는 글을 편집할 때 골라 쓰세요.
- 9월 카드는 2026년 9월에 계산된 사례를 다룹니다. 창작 상담 사례 카드는 가상의 인물 이야기를 소개합니다.
- 게시용 HTML의 그림은 서비스에서 제공하는 공개 원화 URL을 사용합니다. images에는 같은 그림을 담았습니다. UTM의 source는 wordpress/tistory, medium은 referral, campaign은 moonlit-blog-guide이며 content는 주제별 ID입니다. links.json에서 24개 연결 주소를 확인할 수 있습니다.
`;

const files = new Map();
const items = [];
const links = [];
for (const card of cards) {
  const image = new URL(card.image.src, site).href;
  const local = 'images/' + card.id + '.webp';
  files.set(local, await fs.readFile(path.join(repo, 'public', card.image.src)));
  for (const platform of Object.keys(platforms)) {
    const href = linkFor(card, platform);
    const render = platform === 'wordpress' ? wordpress : tistory;
    const raw = render(card, href, image);
    const file = platform + '/' + card.id + '.html';
    files.set(file, Buffer.from(raw + '\n'));
    items.push({card, platform, raw, local: render(card, href, local)});
    links.push({topic: card.topic, platform, file, href, image, alt: card.image.alt});
  }
}
files.set('index.html', Buffer.from(preview(items)));
files.set('README.md', Buffer.from(instructions));
files.set('links.json', Buffer.from(JSON.stringify(links, null, 2) + '\n'));

const archive = {};
for (const [name, bytes] of files) {
  const file = path.join(output, name);
  await fs.mkdir(path.dirname(file), {recursive: true});
  await fs.writeFile(file, bytes);
  archive[name] = [bytes, {level: name.endsWith('.webp') ? 0 : 6, mtime: new Date(2026, 0, 1)}];
}
await fs.writeFile(output + '.zip', zipSync(archive));
console.log(`${cards.length}개 주제, ${links.length}개 삽입 코드 · ${output}.zip`);
