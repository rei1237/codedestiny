import { generatePageMetadata } from "@/lib/generate-page-metadata";
import PremiumCompatEntry from "../PremiumCompatEntry";
import SajuCompatPremiumClient from "./SajuCompatPremiumClient";
import styles from "./premium.module.css";

// 두 사람의 생년월일을 받아 결제로 이어지는 화면이라 색인하지 않는다. 공개 설명은 /saju/compatibility/.
export function generateMetadata() {
  return generatePageMetadata({
    path: "/saju/compatibility/premium/",
    title: "연이의 사주 고급 궁합 | 꿀꿀운세",
    description: "두 사람의 사주로 잘 맞는 점과 대화가 엇갈리는 이유, 앞으로 3년의 관계 흐름을 연이가 풀어 드려요.",
    noindex: true,
  });
}

export default function SajuCompatPremiumPage() {
  return (
    <main className={styles.intake}>
      <PremiumCompatEntry detail />
      <SajuCompatPremiumClient />
    </main>
  );
}
