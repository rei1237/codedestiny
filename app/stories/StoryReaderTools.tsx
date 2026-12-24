'use client';

// 텍스트 리더의 읽기 편의: 글자 크기 3단과 이어 읽기.
// 이 기기 브라우저에만 저장한다(회차 id 와 글자 크기 값뿐, 개인정보 없음). 저장이 막혀 있어도 기본값으로 정상 표시한다.
import {useEffect, useState} from 'react';
import {StoryHubLink, useStoryLocale} from './StoryHubCopy';

const LAST_EPISODE_KEY = 'cd:novel:last-episode';
const FONT_SIZE_KEY = 'cd:novel:font-size';
// 본문 문단은 calc(기본 크기 * var(--story-font-scale, 1)) 로 그린다. 보통(1)이 기존 크기다.
const FONT_SCALES = {small: '0.9', normal: '1', large: '1.2'} as const;
type FontSize = keyof typeof FONT_SCALES;
const FONT_SIZES = Object.keys(FONT_SCALES) as FontSize[];

// 소설 UI 문구와 같은 로케일 순서(en·ja·zh-CN·zh-TW). 한국어는 키를 그대로 쓴다.
const COPY: Record<string, Record<string, string>> = {
  '글자 크기': {en: 'Text size', ja: '文字サイズ', 'zh-CN': '字号', 'zh-TW': '字級'},
  '작게': {en: 'Small', ja: '小', 'zh-CN': '小', 'zh-TW': '小'},
  '보통': {en: 'Medium', ja: '中', 'zh-CN': '中', 'zh-TW': '中'},
  '크게': {en: 'Large', ja: '大', 'zh-CN': '大', 'zh-TW': '大'},
  '이어 읽기': {en: 'Continue reading', ja: '続きを読む', 'zh-CN': '继续阅读', 'zh-TW': '繼續閱讀'},
};
const FONT_LABELS: Record<FontSize, string> = {small: '작게', normal: '보통', large: '크게'};
const pick = (locale: string, source: string) => (locale === 'ko' ? source : COPY[source]?.[locale] || source);

/** 회차 화면 위쪽에 붙는다. 마지막으로 읽은 회차를 기록하고 글자 크기를 조절한다. */
export default function StoryReaderTools({episodeId}: {episodeId: string}) {
  const locale = useStoryLocale();
  const [size, setSize] = useState<FontSize>('normal');

  useEffect(() => {
    try {
      localStorage.setItem(LAST_EPISODE_KEY, episodeId);
    } catch {}
  }, [episodeId]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(FONT_SIZE_KEY) as FontSize | null;
      if (saved && saved in FONT_SCALES) setSize(saved);
    } catch {}
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--story-font-scale', FONT_SCALES[size]);
    return () => {
      root.style.removeProperty('--story-font-scale');
    };
  }, [size]);

  const choose = (value: FontSize) => {
    setSize(value);
    try {
      localStorage.setItem(FONT_SIZE_KEY, value);
    } catch {}
  };

  return (
    <div role="group" aria-label={pick(locale, '글자 크기')} className="mt-3 flex flex-wrap items-center gap-2">
      <span className="text-sm">{pick(locale, '글자 크기')}</span>
      {FONT_SIZES.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={size === value}
          onClick={() => choose(value)}
          className={`min-h-11 rounded-lg border px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200 ${
            size === value ? 'border-amber-200/60 bg-amber-100/[0.1] text-amber-100' : 'border-white/20 bg-slate-950 text-slate-200'
          }`}
        >
          {pick(locale, FONT_LABELS[value])}
        </button>
      ))}
    </div>
  );
}

/** 목록 화면용. 마운트 뒤에만 그려서 서버 출력과 색인 본문은 그대로다. */
export function StoryContinueLink({episodes}: {episodes: {slug: string; no: string}[]}) {
  const locale = useStoryLocale();
  const [slug, setSlug] = useState('');

  useEffect(() => {
    try {
      setSlug(localStorage.getItem(LAST_EPISODE_KEY) || '');
    } catch {}
  }, []);

  const episode = slug ? episodes.find((item) => item.slug === slug) : null;
  if (!episode) return null;

  return (
    <p className="mt-6">
      <StoryHubLink
        href={`/stories/${episode.slug}/`}
        className="inline-flex min-h-11 items-center rounded-xl border border-amber-200/40 bg-amber-100/[0.08] px-4 py-2 text-sm font-semibold text-amber-100 hover:bg-amber-100/[0.14]"
      >
        {pick(locale, '이어 읽기')}: {episode.no}
      </StoryHubLink>
    </p>
  );
}
