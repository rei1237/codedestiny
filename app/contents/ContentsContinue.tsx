'use client';

import Link from 'next/link';
import {useEffect, useState} from 'react';
import styles from './contents.module.css';

// 두 키 모두 이미 쓰이는 저장값을 읽기만 한다(새 저장 없음).
// 소설: app/stories/StoryReaderTools.tsx 의 LAST_EPISODE_KEY, 음악: app/music/_hooks/useMusicPlayer.ts 의 STORAGE_KEY.
const NOVEL_LAST_EPISODE_KEY = 'cd:novel:last-episode';
const MUSIC_PLAYER_KEY = 'code-destiny:music-player:v1';

type Saved = {slug: string; music: boolean};
type Labels = {label: string; novel: string; novelShort: string; music: string; musicShort: string};

function readSaved(): Saved {
  const saved: Saved = {slug: '', music: false};
  try {
    saved.slug = localStorage.getItem(NOVEL_LAST_EPISODE_KEY) || '';
    const raw = localStorage.getItem(MUSIC_PLAYER_KEY);
    saved.music = Boolean(raw && typeof JSON.parse(raw)?.trackId === 'string');
  } catch {}
  return saved;
}

/** 이어 보던 것이 있을 때만 한 줄로 보인다. 저장값은 브라우저에만 있어 마운트 뒤에 그린다.
 * 360 폭에서도 한 줄에 들어가게 보이는 글자는 짧게 쓰고, 전체 문장은 aria-label 로 읽힌다. */
export default function ContentsContinue({episodes, labels}: {episodes: Array<{slug: string; no: string}>; labels: Labels}) {
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    setSaved(readSaved());
  }, []);

  const episode = saved?.slug ? episodes.find((item) => item.slug === saved.slug) : null;
  if (!saved || (!episode && !saved.music)) return null;

  return (
    <p className={styles.continue} data-cd-contents-continue>
      <span className={styles.continueLabel}>{labels.label}</span>
      {episode && (
        <Link href={`/stories/${episode.slug}/`} aria-label={labels.novel.replace('{no}', episode.no)}>
          {labels.novelShort.replace('{no}', episode.no)}
        </Link>
      )}
      {saved.music && (
        <Link href="/music/" aria-label={labels.music}>
          {labels.musicShort}
        </Link>
      )}
    </p>
  );
}
