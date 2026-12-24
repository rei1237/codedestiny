import { Suspense } from 'react';
import ChannelOpenClient from './ChannelOpenClient';
export const metadata = { title: '채널에서 이어 가기 | 꿀꿀 운세', description: '카카오톡 채널에서 고른 안내 화면으로 이동합니다.', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export default function Page() { return <Suspense><ChannelOpenClient /></Suspense>; }
