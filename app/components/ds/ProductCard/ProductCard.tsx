import Link from "next/link";
import PriceTag from "../PriceTag/PriceTag";
import styles from "./ProductCard.module.css";

export type ProductCardImage = { src: string; alt: string; width: number; height: number };

export type ProductCardProps = {
  /** default: 그림 3:2. feature: 카드 2:3 세로, 그림 1:1. */
  variant?: "default" | "feature";
} & (
  | { skeleton: true }
  | {
      skeleton?: false;
      title: string;
      /** 이 상담이 풀어 주는 고민 한 줄. */
      question?: string;
      image: ProductCardImage;
      /** 가격 레지스트리 키. 가격은 PriceTag 로만 그린다. */
      priceKey?: string;
      href: string;
      /** 담당 마스터 이름. 제목 위 작은 줄. */
      master?: string;
      badge?: string;
    }
);

/** 상품 카드. 카드 전체가 링크 하나다(안에 다른 버튼·링크를 넣지 않는다). */
export default function ProductCard(props: ProductCardProps) {
  const cls = `${styles.card} ${props.variant === "feature" ? styles.feature : ""}`.trim();
  if (props.skeleton) {
    return (
      <div className={cls} data-skeleton="" aria-hidden="true">
        <span className={`${styles.media} ${styles.bone}`} />
        <span className={styles.body}>
          <span className={`${styles.bone} ${styles.boneTitle}`} />
          <span className={`${styles.bone} ${styles.boneText}`} />
          <span className={`${styles.bone} ${styles.boneShort}`} />
        </span>
      </div>
    );
  }
  const { title, question, image, priceKey, href, master, badge } = props;
  return (
    <Link className={cls} href={href}>
      <span className={styles.media}>
        <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
      </span>
      <span className={styles.body}>
        {master ? <span className={styles.kicker}>{master}</span> : null}
        <strong className={styles.title}>{title}</strong>
        {question ? <span className={styles.question}>{question}</span> : null}
        {badge || priceKey ? (
          <span className={styles.meta}>
            {badge ? <span className={styles.badge}>{badge}</span> : null}
            {priceKey ? <PriceTag featureKey={priceKey} size="sm" /> : null}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
