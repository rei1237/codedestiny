'use client';
import { useEffect } from 'react';
import { IS_APP_BUILD } from '@/lib/app-build-target';
import { useTPick } from '@/lib/i18n/useT';
import { consultListTarget } from '@/lib/navigation/legacy-home-target.mjs';

export default function ConsultationsRedirect() {
  const pick = useTPick('explore', 'ko');
  useEffect(() => {
    window.location.replace(consultListTarget(window.location.search, window.location.hash, IS_APP_BUILD));
  }, []);
  return <main style={{ padding: '48px 20px', textAlign: 'center' }}>
    <h1 style={{ fontSize: 22 }}>{pick('explore.title', '둘러보기')}</h1>
    <p><a href={consultListTarget('', '', IS_APP_BUILD)} style={{ display: 'inline-block', padding: '12px 20px' }}>{pick('explore.shelf.deep', '깊은 상담')}</a></p>
  </main>;
}
