import DestinyIcon from "@/app/components/icons/DestinyIcon";
import { CHAPTER_TOTAL, FEATURE_AMOUNT_KRW } from "./premium/_lib/premium-delivery";
import styles from "./PremiumCompatEntry.module.css";

// 공개 소개와 입력 화면에서 같은 표지와 가격을 쓴다.
export default function PremiumCompatEntry({ detail = false, paymentLabel = `단건 결제 ${FEATURE_AMOUNT_KRW.toLocaleString("ko-KR")}원` }) {
  const Title = detail ? "h1" : "strong";
  return (
    <header className={styles.entry}>
      <img
        src="/images/yeoni/compatibility.webp"
        width={1080}
        height={720}
        alt="찻잔 두 개를 앞에 두고 이야기를 기다리는 연이"
        loading={detail ? "eager" : "lazy"}
        decoding="async"
      />
      <div className={styles.copy}>
        <Title className={styles.title}>연이의 고급 궁합</Title>
        <p className={styles.question}>좋아하는데 왜 자꾸 엇갈릴까요?</p>
        <p className={styles.description}>
          두 사람의 사주를 보며 서로 끌리는 이유와 다툰 뒤 건넬 말을 함께 찾아봐요.
        </p>
        <p className={styles.price} data-price="">풀이 {CHAPTER_TOTAL}장{paymentLabel ? ` · ${paymentLabel}` : ""}</p>
        <a className={styles.start} href={detail ? "#compat-form" : "/saju/compatibility/premium/#compat-form"}>
          <DestinyIcon name="heart" size={18} variant="filled" />
          {detail ? "두 사람 정보 입력하기" : "고급 궁합 보기"}
        </a>
      </div>
    </header>
  );
}
