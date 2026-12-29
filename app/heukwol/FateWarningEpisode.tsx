import ServiceCover from "@/app/components/ServiceCover";
import MasterEpisode from '@/app/components/webtoon/MasterEpisode';
import styles from './fate-warning.module.css';

export default function FateWarningEpisode({priceLabel}: {priceLabel: string}) {
  return (
    <MasterEpisode id="heukwol" anchor="heukwol-story" primary eager guideArt={false}
      coverArt={<ServiceCover id="heukwol" alt="일식이 드리운 밤의 흑월" />}
      price={<span>단건 {priceLabel} · 27장 리포트 · PDF</span>}
      startHref="#heukwol-profile">
      <div className={styles.ending}>
        <h2>내 열두 달 중, 종은&nbsp;언제&nbsp;울릴까요?</h2>
        <p>흑월은 사주와 자미두수로 앞으로 10년 중 조심할 해를 짚어요. 내가 고른 한 해는 1월부터 12월까지, 어느 달에 속도를 늦추면 좋을지 한 달씩 살펴요.</p>
        <p>연이는 내 장점이 언제 부담으로 바뀌는지 풀어 줘요. 네오는 그때 멈출 일과 바꿔 볼 행동을 짚어요. 내 질문의 답과 한 해 실천 계획까지 27장에 담아 PDF로도 볼 수 있어요.</p>
        <small>사고나 질병이 생길 확률을 예측하지 않아요. 안전과 건강에 관한 내용은 생활 습관을 점검하는 데 활용해 주세요.</small>
      </div>
    </MasterEpisode>
  );
}
