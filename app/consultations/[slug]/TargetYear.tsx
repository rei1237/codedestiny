'use client';

import { useEffect, useState } from 'react';
import { defaultNewYearTargetYear } from '@/lib/fortune/new-year-target-year.mjs';

/**
 * 상세 제목 속 신년운세 연도. 정적 내보내기라 HTML 에는 빌드한 날의 기본 연도가 들어가고,
 * 하이드레이션 뒤에 시작 화면과 같은 함수로 다시 계산한다 — 새해가 지나 다시 빌드하기 전에도 두 화면이 같은 해를 말한다.
 */
export default function TargetYear({ initial }: { initial: number }) {
  const [year, setYear] = useState(initial);
  useEffect(() => { setYear(defaultNewYearTargetYear()); }, []);
  return <>{year}</>;
}
