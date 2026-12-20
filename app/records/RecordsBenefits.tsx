"use client";
import { useEffect, useState } from 'react';
import { authFetch } from '@/app/_lib/auth-client';
import { getApiUrl } from '@/app/_lib/api-config';
import { ensureUserAccessLoaded, useUserAccess } from '@/app/_lib/user-session-cache';
import { resolveMonthlyStoneBalance } from '@/app/_lib/monthly-stone';
import { formatKrwAmount } from '@/lib/payment/coin-pricing';
import { recordsCopy } from '@/lib/records/copy';
import type { RuntimeLocale } from '@/lib/i18n/dictionary';
import styles from './records.module.css';

// 이용권 남은 한도는 서버가 access-state 에 계산해 둔 passUsage.remainingKRW 만 읽는다(헤더 AuthWidget 과 같은 값).
// null 은 '0' 이 아니라 '셀 수 없음'이라 칸을 그리지 않는다.
function passRemainingKRW(state: unknown): number | null {
  const snapshot = (state as { hasActivePass?: boolean; entitlementSnapshot?: { passUsage?: { remainingKRW?: unknown } } } | null);
  if (!snapshot?.hasActivePass) return null;
  const value = Number(snapshot.entitlementSnapshot?.passUsage?.remainingKRW);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

// 보관함 맨 위 '내 혜택' 요약. 새 조회 API 없이 기존 값만 읽고(access-state·꿀방울 잔액), 읽지 못한 칸은 숨긴다.
export default function RecordsBenefits({ userKey, locale }: { userKey: string; locale: RuntimeLocale }) {
  const c = recordsCopy(locale), access = useUserAccess();
  const [honey, setHoney] = useState<number | null>(null);
  useEffect(() => {
    ensureUserAccessLoaded({ force: false, includeProfile: false, includeBilling: false, reason: 'records-benefits' }).catch(() => { /* 요약은 부가 정보다. */ });
    let active = true; setHoney(null);
    authFetch(getApiUrl('/api/honey/attendance'), { credentials: 'include', cache: 'no-store' })
      .then(async response => { const data = await response.json(); if (active && response.ok && Number.isSafeInteger(data?.balance)) setHoney(data.balance); })
      .catch(() => { /* 잔액을 못 읽으면 그 칸만 뺀다. */ });
    return () => { active = false; };
  }, [userKey]);
  const number = (value: number) => value.toLocaleString(locale);
  const pass = passRemainingKRW(access.accessState), stones = resolveMonthlyStoneBalance(access.accessState);
  const rows = [
    pass !== null && [c.passLeft, formatKrwAmount(pass, locale)],
    stones !== null && [c.moonstone, `${number(stones)}${c.countUnit}`],
    honey !== null && [c.honey, `${number(honey)}${c.dropUnit}`],
  ].filter(Boolean) as [string, string][];
  return <section className={styles.benefits} aria-labelledby="records-benefits-title">
    <h2 id="records-benefits-title">{c.benefits}</h2>
    {rows.length > 0 && <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    <p><a href="/points/history/">{c.receipts}</a><a href="/points/">{c.pointsLink}</a></p>
  </section>;
}
