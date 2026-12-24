import Image from 'next/image';
import Link from 'next/link';
import {buildSeoMetadata} from '@/lib/seo';
import {buildBreadcrumbJsonLd, buildWebPageJsonLd} from '@/lib/structured-data';
import {BRAND_FACTS} from '@/lib/brand/brand-facts.mjs';
import {SERVICE_GUIDE_LABEL} from '@/lib/brand/service-guide-webtoon.mjs';
import {STORY_EPISODES} from '@/lib/stories/vn';
import copy from '@/public/i18n/ko/contentsHome.json';
import ContentsContinue from './ContentsContinue';
import TutorialWebtoon from '@/components/tutorial/TutorialWebtoon';
import styles from './contents.module.css';

// 달빛 이야기: 웹툰·라이트 노벨·음악으로 가는 진입을 한 화면에 모은다. 기존 경로와 기존 표지로 연결만 한다.
// 문구는 public/i18n/ko/contentsHome.json, 브랜드 이름은 lib/brand/brand-facts.mjs 가 정본이다.
const t = copy.contentsHome;
const brand = BRAND_FACTS.service.name;
const path = '/contents';
const pageTitle = `${t.metaTitle} - ${brand}`;

export const metadata = buildSeoMetadata({
  path,
  title: pageTitle,
  description: t.metaDescription,
  keywords: t.metaKeywords,
});

const jsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    buildBreadcrumbJsonLd([
      {name: t.breadcrumbHome, path: '/'},
      {name: t.title, path: `${path}/`},
    ]),
    buildWebPageJsonLd({title: pageTitle, description: t.metaDescription, path: `${path}/`}),
  ],
});

type Entry = {href: string; title: string; desc: string; tag: string; image: string; width: number; height: number; alt: string};

// 표지는 모두 정적 셸(/ggulggul/)이 같은 링크에 이미 쓰는 그림이다.
const WEBTOONS: Entry[] = [
  {href: '/entry-webtoon/', title: SERVICE_GUIDE_LABEL, desc: t.webtoonGuideDesc, tag: t.webtoonGuideTag, image: '/images/story-comics/guide/cover-320.webp', width: 320, height: 213, alt: t.webtoonGuideAlt},
  {href: '/recipes/', title: t.webtoonRecipeTitle, desc: t.webtoonRecipeDesc, tag: t.webtoonRecipeTag, image: '/images/five-elements/recipe-entry-640.webp', width: 640, height: 427, alt: t.webtoonRecipeAlt},
  {href: '/moonlit-lotus/story/', title: t.webtoonLotusTitle, desc: t.webtoonLotusDesc, tag: t.webtoonLotusTag, image: '/assets/moonlit-lotus/story-v1/cut-01-640.webp', width: 640, height: 320, alt: t.webtoonLotusAlt},
];
const NOVELS: Entry[] = [
  {href: '/stories/', title: t.novelStoriesTitle, desc: t.novelStoriesDesc.replace('{count}', String(STORY_EPISODES.length)), tag: t.novelStoriesTag, image: '/images/novel/yeongnyangi-cover-640.webp', width: 640, height: 427, alt: t.novelStoriesAlt},
];
const MUSIC: Entry[] = [
  {href: '/music/', title: t.musicPlaylistTitle, desc: t.musicPlaylistDesc, tag: t.musicPlaylistTag, image: '/images/home/mv/moonlight-destiny-poster-640.webp', width: 640, height: 360, alt: t.musicPlaylistAlt},
];
const CONTINUE_EPISODES = STORY_EPISODES.map(({slug, no}) => ({slug, no}));

function EntryList({items}: {items: Entry[]}) {
  return (
    <ul className={styles.catalog}>
      {items.map((item) => (
        <li key={item.href}>
          <Link className={styles.entry} href={item.href} data-cd-contents-entry={item.href}>
            <span className={styles.poster}>
              <Image src={item.image} width={item.width} height={item.height} sizes="120px" alt={item.alt} />
            </span>
            <span className={styles.entryCopy}>
              <strong>{item.title}</strong>
              <span className={styles.entryDesc}>{item.desc}</span>
              <span className={styles.tag}>{item.tag}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ContentsHomePage() {
  return (
    <main className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd}} />
      <div className={styles.wrap}>
        <nav className={styles.top} aria-label={t.topNavLabel}>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- legacy shell navigation */}
          <a href="/ggulggul/">{t.topHome.replace('{brand}', brand)}</a>
        </nav>
        <header className={styles.hero}>
          <p className={styles.kicker}>{t.kicker}</p>
          <h1>{t.title}</h1>
          <p className={styles.lead}>{t.lead}</p>
          <ContentsContinue episodes={CONTINUE_EPISODES} labels={{label: t.continueLabel, novel: t.continueNovel, novelShort: t.continueNovelShort, music: t.continueMusic, musicShort: t.continueMusicShort}} />
        </header>

        <section className={styles.group} aria-labelledby="contents-webtoon">
          <h2 id="contents-webtoon">{t.webtoonTitle}</h2>
          <p className={styles.groupLead}>{t.webtoonLead}</p>
          <EntryList items={WEBTOONS} />
          <TutorialWebtoon id="service-tour" className={styles.tutorial} />
        </section>

        <section className={styles.group} aria-labelledby="contents-novel">
          <h2 id="contents-novel">{t.novelTitle}</h2>
          <p className={styles.groupLead}>{t.novelLead}</p>
          <EntryList items={NOVELS} />
          <p className={styles.more}>
            <span>{t.novelMoreLabel}</span>
            <a href="/codedestiny-novel.html">{t.novelVisual}</a>
            <Link href="/world/">{t.novelWorld}</Link>
          </p>
        </section>

        <section className={styles.group} aria-labelledby="contents-music">
          <h2 id="contents-music">{t.musicTitle}</h2>
          <p className={styles.groupLead}>{t.musicLead}</p>
          <EntryList items={MUSIC} />
          <p className={styles.more}>
            <span>{t.musicMoreLabel}</span>
            <Link href="/music/guide/">{t.musicGuide}</Link>
          </p>
        </section>

        <section className={styles.next} aria-labelledby="contents-next">
          <h2 id="contents-next">{t.nextTitle}</h2>
          <p>{t.nextLead}</p>
          <div className={styles.bottom}>
            <Link href="/saju/free/">{t.nextFreeSaju}</Link>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- legacy shell navigation */}
            <a href="/ggulggul/">{t.nextHome.replace('{brand}', brand)}</a>
          </div>
        </section>
      </div>
    </main>
  );
}
