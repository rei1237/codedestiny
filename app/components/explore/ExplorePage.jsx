import registry from '@/lib/marketing/yehwa-home.generated.json';
import details from '@/lib/marketing/feature-visual-details.generated.json';
import { addExploreEntries } from '@/lib/marketing/explore-entries.mjs';
import light from '@/lib/payment/light-fortunes.generated.json';
import catalog from '@/public/i18n/ko/catalog.json';
import { IS_APP_BUILD } from '@/lib/app-build-target';
import { getLocalizedPublicHref } from '@/lib/i18n/routes';
import { localeUrlSegment } from '@/lib/i18n/locales';
import { WORRY_ITEMS, exploreCards, exploreConceptCards, localizeCards, localizedShellHref } from '@/lib/marketing/explore-cards.mjs';
import { READS, TOPIC_IDS } from '@/lib/marketing/explore-view.mjs';
import Explore from './Explore';
import s from './Explore.module.css';

// 조건이 붙은 주소로 들어오면 기본 목록이 잠깐 보였다가 바뀌는 것을 막는다. 화면이 안 열려도 4초 뒤에는 보인다.
const HOLD = "if(/[?&](topic|worry|shelf|free|q|method|price|sort|view)=/.test(location.search)){var d=document.documentElement.dataset;d.exploreFiltered='';setTimeout(function(){delete d.exploreFiltered},4000)}";
const lightKeys = new Set(light.keys);

/**
 * 둘러보기 화면. 서버에서 모든 서비스 링크를 첫 HTML에 싣고, 고르는 동작만 브라우저에서 한다.
 * directory: 카드가 아닌 묶음 링크. 한국어 화면에만 있다.
 */
export default function ExplorePage({ locale = 'ko', runtime = locale, copy, conceptCopy, directory }) {
  const localizeHref = href => {
    if (locale === 'ko') return href;
    return localizedShellHref(href, localeUrlSegment(locale)) || getLocalizedPublicHref(href, locale);
  };
  const source = exploreCards(registry, catalog, { app:IS_APP_BUILD }).map(card => (lightKeys.has(card.fk) ? { ...card, light:true } : card));
  const localized = copy.cards ? localizeCards(source, copy.cards, localizeHref) : source;
  const cards = addExploreEntries(localized, details.items, { locale: runtime, app: IS_APP_BUILD });
  const { index, pass, ...words } = copy;
  const byId = new Map(cards.map(card => [card.id, card]));
  const reads = READS.map(id => (id === 'guides' ? { id, href:localizeHref('/guides/') } : { id, href:byId.get(id).href }));
  const groups = [...TOPIC_IDS.map(id => [copy.topic[id], cards.filter(card => !card.read && card.t[0] === id)]), [copy.shelf.read, cards.filter(card => card.read)]];
  const listed = new Set(cards.map(card => card.href));
  if (IS_APP_BUILD) listed.add('/fortune/date/'); // 앱에는 없는 화면이다(scripts/build-mobile-app.mjs REMOVED_ROUTE_DIRS).
  return (
    <main className={s.page} lang={runtime}>
      <script dangerouslySetInnerHTML={{ __html:HOLD }} />
      <div className={s.wrap}>
        <Explore locale={runtime} copy={{ ...words, cards:copy.cards && {} }} cards={cards} concepts={exploreConceptCards(conceptCopy)} worries={WORRY_ITEMS} reads={reads} />
        <details className={s.index}>
          <summary>{index.title}</summary>
          {groups.map(([title, items]) => (
            <section key={title}><h3>{title}</h3><ul>{items.map(card => <li key={card.id}><a href={card.href}>{card.n}</a></li>)}</ul></section>
          ))}
          {directory?.map(group => (
            <section key={group.id}><h3>{group.title}</h3><ul>{group.links.filter(link => !listed.has(link.href)).map(link => <li key={link.href}><a href={link.href} aria-label={link.ariaLabel}>{link.label}</a></li>)}</ul></section>
          ))}
        </details>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 외국어 화면과 같은 전체 이동 */}
        <a className={s.pass} href={IS_APP_BUILD ? '/app/store/' : '/points/'}>{pass}</a>
      </div>
    </main>
  );
}
