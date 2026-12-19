'use client';

import {useEffect, useState} from 'react';
import {kstTodayYmd} from '@/app/diary/_lib/kst-date';
import {browserStorage} from '../_audio/music-preference';
import {scopeWritable} from '../_lib/private-store';
import {addVisit, visitDays, visitKey} from '../_lib/bead-session';
import LotusBloom from './LotusBloom';
import styles from './PrayerBeads.module.css';

export function markVisit(scope: string) {
  return scopeWritable(scope) && addVisit(browserStorage(), scope, kstTodayYmd());
}

export default function VisitLotus({scope, refresh}: {scope: string; refresh: number}) {
  const [visit, setVisit] = useState<{scope: string; count: number}>();
  useEffect(() => {
    const key = visitKey(scope);
    const read = () => {
      try {
        const storage = browserStorage();
        const count = storage ? visitDays(storage.getItem(key)).length : -1;
        setVisit({scope, count});
      } catch { setVisit({scope, count: -1}); }
    };
    const sync = (e: StorageEvent) => { if (!e.key || e.key === key) read(); };
    read();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [scope, refresh]);

  if (visit?.scope !== scope) return null;
  const {count} = visit;
  if (count < 0) return <p role="status">연꽃을 불러오지 못했어요. 브라우저의 저장 설정을 확인해 주세요.</p>;
  return <section className={styles.visit} aria-label="나의 연꽃">
    {count === 7 ? <>
      <LotusBloom lit={7} painting/>
      <h3>일곱 날의 연꽃이 피었어요</h3>
      <details>
        <summary>연이의 편지 읽기</summary>
        <p>일곱 번의 하루를 모아 꽃 한 송이를 피우셨네요. 처음 이곳에 오던 날, 어떤 마음을 안고 계셨나요?</p>
        <p>그때 적고 싶었던 소원을 오늘 한 번 더 떠올려 보세요. 지금은 마음이 조금 달라졌다면, 오늘의 소원을 새로 적어도 좋아요.</p>
        <p>달빛 연화당에서, 연이 드림</p>
      </details>
    </> : <>
      <div className={styles.bud}><LotusBloom lit={count}/></div>
      <h3>나의 연꽃 · {count}/7일</h3>
      <p>절을 하거나 염주를 굴린 날마다 꽃잎이 한 장씩 피어요. 쉬어도 괜찮아요. 일곱 날이 모이면 연이의 편지가 도착해요.</p>
    </>}
  </section>;
}
