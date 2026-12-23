import { Suspense } from 'react';
import OpenSavedResultClient from './OpenSavedResultClient';
export const metadata = { title: '저장해 둔 결과 열기 | 꿀꿀 운세', description: '카카오톡으로 받은 링크에서 본인 확인 뒤 저장해 둔 결과를 엽니다.', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export default function Page() { return <Suspense><OpenSavedResultClient /></Suspense>; }
