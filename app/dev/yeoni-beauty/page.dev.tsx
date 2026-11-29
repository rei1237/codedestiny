import type { Metadata } from 'next';
import Image from 'next/image';
import {
  isYeoniBeautyResult,
  resolveYeoniBeautyTheme,
  YEONI_BEAUTY_PRODUCT,
} from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { getExpertCharacter } from '@/src/features/expert-characters';
import styles from './preview.module.css';
import BeautyInputPreview from './BeautyInputPreview';

export const metadata: Metadata = {
  title: `${YEONI_BEAUTY_PRODUCT.title} 개발 미리보기`,
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const sampleTheme = {
  status: 'candidates',
  usefulCandidates: ['wood', 'water'],
  calculationVersion: 'mock-saju-v1',
};

const sample = {
  version: YEONI_BEAUTY_PRODUCT.schemaVersion,
  summary: '새 제품을 고르기 전에, 가지고 있는 제품으로 5분 관리 순서를 정해 보세요.',
  theme: {
    candidates: sampleTheme.usefulCandidates,
    calculationVersion: sampleTheme.calculationVersion,
    explanation: '목은 자라나는 가지를, 수는 물이 흐르는 여유를 떠올리게 해요. 오늘은 그 두 가지 이미지를 한 번에 하나씩 살피는 관리의 테마로 삼았어요.',
  },
  routine: [
    { candidateId: 'mock-label', guidance: '가지고 있는 제품의 라벨에서 용도와 사용법을 살펴봐요.' },
    { candidateId: 'mock-familiar', guidance: '익숙한 제품을 하나 골라 표시된 사용법에 따라 사용해요.' },
  ],
  selectionCriteria: [
    '가벼운 사용감과 무향을 선호한다면 제품 설명과 향 표기를 살펴보세요.',
    '보유 제품을 먼저 살펴보고, 필요할 때에만 예산 안에서 새 제품을 비교해요.',
  ],
  precautions: ['제품마다 사용 부위와 방법이 다를 수 있으니 제품 표시를 먼저 확인해 주세요.'],
  alternative: {
    candidateId: 'mock-familiar',
    guidance: '오늘 시간이 짧다면 익숙한 기본 관리 순서 한 가지만 이어가세요.',
  },
  contentVersion: 'mock-content-v1',
};

const profileStates = [
  {
    id: 'missing-profile',
    title: '저장된 프로필이 없어요',
    description: '결과 예시는 계속 볼 수 있어요. 개인화는 사주 프로필을 등록한 뒤 시작할 수 있어요.',
  },
  {
    id: 'pending-theme',
    title: '오행 후보를 아직 확인하기 어려워요',
    description: '프로필의 출생정보를 확인해 주세요. 사주 엔진에서 후보를 확인할 때까지 결과 예시를 볼 수 있어요.',
  },
];

export default function YeoniBeautyPreviewPage() {
  const master = getExpertCharacter(YEONI_BEAUTY_PRODUCT.master);
  const theme = resolveYeoniBeautyTheme(sampleTheme);
  const ready = isYeoniBeautyResult(sample, { theme, candidateIds: ['mock-label', 'mock-familiar'] });

  return (
    <main className={styles.page} lang="ko" translate="no" data-cd-no-trans>
      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1>{YEONI_BEAUTY_PRODUCT.title}</h1>
          <p>사주에서 읽은 오행을 오늘의 테마로 삼고, 내 취향과 시간에 맞는 관리 순서를 연이와 함께 정리해요.</p>
          <a className={styles.previewLink} href="#beauty-sample">결과 예시 보기</a>
          <p className={styles.previewNotice}>개발 미리보기 · 가상 프로필과 예시 문구를 사용해요.</p>
        </div>
        <Image className={styles.portrait} src={master.moods.idle.src} alt="꽃무늬 블라우스 차림의 연이" width={384} height={452} priority />
      </header>

      <article className={styles.reading} id="beauty-sample" aria-labelledby="beauty-sample-title">
        <header>
          <h2 id="beauty-sample-title">결과 예시</h2>
          <p className={styles.conditions}>5분 관리 · 가벼운 사용감 · 무향 선호 · 보유 제품 활용</p>
        </header>
        {ready ? (
          <>
            <p className={styles.lead}>{sample.summary}</p>
            <section aria-labelledby="theme-heading">
              <h3 id="theme-heading">오늘의 오행 테마 · 목과 수</h3>
              <p>{sample.theme.explanation}</p>
            </section>
            <section aria-labelledby="routine-heading">
              <h3 id="routine-heading">5분 관리 순서</h3>
              <ol>{sample.routine.map(step => <li key={step.candidateId}>{step.guidance}</li>)}</ol>
            </section>
            <section aria-labelledby="selection-heading">
              <h3 id="selection-heading">제품을 고를 때</h3>
              <ul>{sample.selectionCriteria.map(criterion => <li key={criterion}>{criterion}</li>)}</ul>
            </section>
            <section aria-labelledby="care-heading">
              <h3 id="care-heading">사용할 때 확인할 점</h3>
              <p>{sample.precautions[0]}</p>
              <h3>바쁜 날의 대안</h3>
              <p>{sample.alternative.guidance}</p>
            </section>
          </>
        ) : <p role="status">결과 예시를 준비하고 있어요.</p>}
      </article>

      <section className={styles.profileStates} aria-labelledby="profile-heading">
        <h2 id="profile-heading">프로필을 확인해야 할 때</h2>
        {profileStates.map(state => (
          <details key={state.id} id={state.id}>
            <summary>{state.title}</summary>
            <p>{state.description}</p>
          </details>
        ))}
      </section>

      {process.env.NEXT_PUBLIC_MOCK_DEV === '1' && <BeautyInputPreview />}

      <section className={styles.terms} aria-labelledby="terms-heading">
        <h2 id="terms-heading">이용 안내</h2>
        <p>제공 예정인 개인화 결과는 생성형 AI가 검토된 뷰티 정보와 선택한 선호 항목을 바탕으로 정리해요. 오행은 문화적 테마로 풀어드려요.</p>
        <p>가격과 제공 시간은 확정되면 안내해요. 개발 화면은 가상 프로필과 선택값으로 검수할 수 있어요.</p>
      </section>
    </main>
  );
}
