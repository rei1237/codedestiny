import { homeStories } from '../brand/home-stories.mjs';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
// 대표 상담 4장은 상품 카드와 같은 반실사 일러스트(service-introductions, 3:2)를 자르지 않고 줄인 그림(shelf-art-*)을 쓴다(2026-12-20 사용자 지시).
// 표지 상자가 aspect-ratio 3/2 이므로 4:5 로 자르면 얼굴이 잘린다.
const featured = ['new-year', 'love-secret', 'heukwol', 'life-book'];
// 기본 운세 체계는 같은 '이야기' 섹션의 '웹툰으로 배우는 여섯 가지 운세' 카드가 맡는다. 서가 전체 보기에서 같은 이름이 또 나오지 않게 한다.
// 다만 상담 웹툰 입구는 서가가 유일하므로 빼지 않고, 서가에서는 유료 상담 상품명으로 보여 이름이 겹치지 않게 한다.
const shelfTitles = { ziwei: '자미두수 상담', astrology: '서양 점성술 상담', vedic: '베다점 상담' };

function storyCard({ id, title, lead }) {
  const href = id === 'heukwol' ? '/heukwol/#heukwol-story' : `/consultations/${id}/#story`;
  return `<li><a class="yh-book" href="${href}"><span class="yh-book-cover">${featured.includes(id) ? `<img src="/images/story-comics/${id}/shelf-art-320.webp" srcset="/images/story-comics/${id}/shelf-art-320.webp 320w, /images/story-comics/${id}/shelf-art-640.webp 640w" sizes="(max-width: 600px) 46vw, 260px" width="640" height="427"` : `<img src="/images/story-comics/${id}/shelf.webp" width="320" height="400"`} alt="" loading="lazy" decoding="async"><strong>${escape(shelfTitles[id] || title)}</strong></span><span class="yh-book-lead">${escape(lead)}</span></a></li>`;
}

export function renderStoryLibrary() {
  return `<section class="yh-library" aria-labelledby="homeStoryTitle">
    <header class="yh-shelf-head"><h2 id="homeStoryTitle" tabindex="-1">달빛 웹툰 서가</h2>
      <nav aria-label="웹툰 종류"><a href="#yhStorySeries">이야기 웹툰</a><a href="#yhStoryConsult">상담 웹툰</a><a href="#yhStoryGuide">이용 안내</a></nav></header>
    <div class="yh-story-pair" id="yhStorySeries"><a href="/recipes/"><img src="/images/five-elements/recipe-entry-640.webp" width="640" height="427" alt="" loading="lazy"><span><strong>연이의 사주 요리법</strong><small>요리법 레시피 웹툰 보기</small></span></a>
    <a href="/moonlit-lotus/story/"><img src="/assets/moonlit-lotus/story-v1/cut-01-640.webp" width="640" height="427" alt="" loading="lazy"><span><strong>달빛 연화당</strong><small>연이의 이야기 읽기</small></span></a></div>
    <h3 id="yhStoryConsult">대표 상담을 웹툰으로</h3><ul class="yh-book-grid">${featured.map(id=>storyCard(homeStories.find(story=>story.id===id))).join('')}</ul>
    <details class="yh-shelf-more"><summary>웹툰 전체 보기</summary><ul class="yh-book-grid">${homeStories.filter(story=>!featured.includes(story.id)).map(storyCard).join('')}</ul></details>
    <a class="yh-shelf-guide" id="yhStoryGuide" href="/entry-webtoon/"><img src="/images/story-comics/guide/cover-320.webp" width="72" height="64" alt="" loading="lazy"><strong>꿀꿀운세 이용 안내 웹툰</strong><span aria-hidden="true">→</span></a>
  </section>`;
}
