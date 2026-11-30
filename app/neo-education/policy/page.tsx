import type { Metadata } from 'next';
import { NEO_EDUCATION_POLICY } from '@/lib/neo-education/policy.mjs';
import styles from '../neo.module.css';
export const metadata: Metadata = { title: '네오의 별빛 진로 지도 · 상품 이용·개인정보 안내', description: '네오의 별빛 진로 지도 상품 이용과 개인정보 처리에 관한 부속정책 초안, 준비 상태 및 현행 정책을 안내합니다.', robots: { index: false, follow: false, noarchive: true }, referrer: 'no-referrer' };
export default function NeoEducationPolicyPage() {
  return <main className={styles.page} lang="ko"><header className={styles.navigation}><a href="/neo-education/">← 별빛 진로 지도</a><a href="/contact/">권리 행사 문의</a></header><article className={styles.section}><p className={styles.eyebrow}>SERVICE & PRIVACY NOTICE</p><h1>상품 이용·개인정보 안내</h1><p>{NEO_EDUCATION_POLICY.notice}</p><p className={styles.small}>정책 버전: {NEO_EDUCATION_POLICY.version} · 준비 중인 초안 · 시행일 미정</p><p>{NEO_EDUCATION_POLICY.aiNotice}</p><p>{NEO_EDUCATION_POLICY.scopeNotice}</p>{NEO_EDUCATION_POLICY.sections.map((section: { id: string; title: string; paragraphs: string[] }) => <section key={section.id} id={section.id}><h2>{section.title}</h2>{section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</section>)}<div className={styles.actions}><a href="/terms-of-service/">현행 이용약관</a><a href="/privacy-policy/">현행 개인정보처리방침</a><a href="/refund-policy/">현행 환불정책</a></div></article></main>;
}
