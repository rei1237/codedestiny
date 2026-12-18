import MasterEpisode from '@/app/components/webtoon/MasterEpisode';
import styles from './fate-warning.module.css';

export default function FateWarningEpisode({priceLabel}: {priceLabel: string}) {
  return (
    <MasterEpisode id="heukwol" anchor="heukwol-story" primary eager
      price={<span>단건 {priceLabel} · 27장 리포트 · PDF</span>}
      startHref="#heukwol-profile">
      <div className={styles.ending}>
        <h2>내가 고른 해에는 언제 멈춰야 할까요?</h2>
        <p>흑월은 사주와 자미두수로 앞으로 10년 중 더 신경 쓸 해를 살펴요. 내가 고른 한 해는 1월부터 12월까지 한 달씩 짚어 줘요.</p>
        <p>연이는 내 장점이 언제 부담으로 바뀌는지 풀어 줘요. 네오는 그때 멈출 일과 바꿔 볼 행동을 짚어요. 질문에 대한 답과 한 해의 실천 계획을 27장에 담아 PDF로도 볼 수 있어요.</p>
        <small>사고나 질병이 생길 확률을 예측하지 않아요. 안전과 건강에 관한 내용은 생활 습관을 점검하는 데 활용해 주세요.</small>
      </div>
    </MasterEpisode>
  );
}
