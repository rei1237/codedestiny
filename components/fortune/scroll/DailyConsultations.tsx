import Image from "next/image";
import type { StorySystem } from "@/lib/fortune/today-scenes";
import { dailyConsultations } from "./daily-consultations.mjs";
import styles from "./daily-consultations.module.css";

type Props = { system: StorySystem; signals: string[]; tomorrow?: boolean };

export default function DailyConsultations({ system, signals, tomorrow = false }: Props) {
  const recommendations = dailyConsultations(system, signals);
  if (!recommendations.length) return null;
  const surface = system === "animal" || system === "zodiac" ? "/fortune/today/" : "/today/";
  return (
    <section className={styles.shelf} aria-label={tomorrow ? "내일의 운세와 이어지는 유료 상담" : "오늘의 운세와 이어지는 유료 상담"} data-cd-cross-sell={surface}>
      <h2>{tomorrow ? "내일" : "오늘"}의 이야기, 조금 더 깊이</h2>
      <p>마음에 남은 주제로 이어지는 유료 상담이에요.</p>
      <ul>
        {recommendations.map(({ id, name, reason, href, image }) => (
          <li key={id}>
            <a href={href} data-cd-cta-placement="related" data-cd-target-service={id}>
              <Image unoptimized src={image} width={640} height={427} alt="" loading="lazy" />
              <div>
                <h3>{name}</h3>
                <p>{tomorrow ? reason.replaceAll("오늘", "내일") : reason}</p>
                <span><span className="sr-only">{name} </span>상담 자세히 보기
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M2 10h15m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
