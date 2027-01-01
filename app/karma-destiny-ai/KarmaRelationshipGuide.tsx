"use client";

import styles from "./karma-relationship-guide.module.css";
import { serviceArtwork } from "@/js/core/popular-services.mjs";

export type RelationshipContext = { person: string; relationship: string; scene: string; myResponse: string; theirResponse: string; wish: string };
export const emptyRelationshipContext = (): RelationshipContext => ({ person: "", relationship: "", scene: "", myResponse: "", theirResponse: "", wish: "" });

const consultationCopy = {
  ko: {
    mode: "어떤 상담을 원하세요?", personal: "나의 반복 습관", pair: "두 사람의 궁합",
    selfHint: "자꾸 반복되는 행동과 그 순간에 시도할 다른 선택을 살펴봐요.",
    pairHint: "두 사람의 사주를 비교해 잘 맞는 점과 부딪히는 이유, 대화 방법을 살펴봐요.",
    partnerTitle: "상대의 출생 정보", permission: "상대에게 이 상담에 출생 정보를 사용해도 된다는 동의를 받았어요.",
    partnerHint: "이름과 성별은 필요 없어요. 시간을 모르면 두 사람의 시주는 비교하지 않아요.",
    pairQuestion: "예를 들어, 다투면 저는 바로 풀고 싶고 상대는 피하는데 어떻게 대화하면 좋을까요?",
    context: "실제로 있었던 일을 적어 주시면 그 장면을 중심으로 상담해요. 실명은 적지 않으셔도 돼요.",
    more: "상황을 더 자세히 적기",
  },
  ja: {
    mode: "どんなご相談ですか？", personal: "自分の習慣", pair: "二人の相性",
    selfHint: "繰り返す行動のきっかけと、次に試せる選択を読み解きます。",
    pairHint: "二人の四柱を比べ、合うところとすれ違う理由、話し合う方法を考えます。",
    partnerTitle: "お相手の出生情報", permission: "この相談で出生情報を使用することにお相手の同意を得ました。",
    partnerHint: "お名前と性別は不要です。出生時間が不明な場合、時柱は比較しません。",
    pairQuestion: "例：けんかの後、すぐ話したい私と時間が必要な相手。どう話せばよいですか？",
    context: "実際の出来事を教えてください。実名は不要です。", more: "状況を詳しく書く",
  },
  en: {
    mode: "Choose a reading", personal: "My habits", pair: "Compatibility",
    selfHint: "Explore what sets a habit in motion and what you could try next time.",
    pairHint: "Compare two Four Pillars charts to explore strengths, friction and how to talk things through.",
    partnerTitle: "Their birth details", permission: "I have their permission to use these details for this reading.",
    partnerHint: "No name or gender needed. If either birth time is unknown we skip the hour comparison.",
    pairQuestion: "For example, I want to talk after a disagreement but they need time. What could I say?",
    context: "Describe what happened in your own words. You can leave out real names.", more: "Add more context",
  },
};
export const karmaModeCopy = (locale: string) => locale === "ko" ? consultationCopy.ko : locale === "ja" ? consultationCopy.ja : consultationCopy.en;

const copy = {
  ko: {
    title: "반복되는 상황이 있나요? (선택)",
    person: "상대의 별칭", relationship: "나와의 관계", scene: "반복되는 장면", myResponse: "그때 나의 반응", theirResponse: "직접 본 상대의 행동", wish: "이번 상담에서 풀고 싶은 것",
    personHint: "예: A, 오래된 친구", relationshipHint: "예: 연인, 전 연인, 가족, 동료",
    sceneHint: "예를 들어, 부탁을 거절하면 멀어질까 봐 계속 떠맡고 결국 서운함이 쌓여요.",
    myResponseHint: "예: 괜찮다고 말한 뒤 연락을 피하게 돼요.", theirResponseHint: "추측한 속마음보다 실제 말과 행동을 적어 주세요.", wishHint: "예: 관계를 지키면서 거절하기, 거리를 둘 기준 찾기",
    guideTitle: "반복되는 습관에서 관계의 실마리까지", guideText: "혼자 고민하는 습관은 내 성향에서, 두 사람의 궁합은 서로의 사주를 비교해 살펴봐요.",
    steps: [["나의 성향", "다섯 운세의 계산 근거에서 강점과 흔들리기 쉬운 지점을 살핍니다."], ["반복되는 고리", "끌림·과한 책임·회피가 어떤 장면에서 소진되는 관계로 이어지는지 짚습니다."], ["풀어갈 실마리", "초기 신호, 경계의 말, 가까이할 때와 거리를 둘 때의 기준을 정리합니다."]],
  },
  en: {
    title: "What keeps happening? (optional)",
    person: "Their nickname", relationship: "Your relationship", scene: "A recurring situation", myResponse: "How you respond", theirResponse: "Their observed behavior", wish: "What you want to resolve",
    personHint: "e.g. A, an old friend", relationshipHint: "e.g. partner, ex, family, colleague", sceneHint: "What happens repeatedly, and how does it affect you?", myResponseHint: "What do you say or do in that moment?", theirResponseHint: "Describe words and actions rather than guessing their thoughts.", wishHint: "e.g. setting a boundary, deciding on distance",
    guideTitle: "Find the knot. Follow the thread.", guideText: "Read your tendencies as clues to understand relationships, rather than a fixed destiny.",
    steps: [["Your tendencies", "Explore strengths and sensitive points through the available chart evidence."], ["The recurring cycle", "Trace how attraction, over-responsibility or withdrawal can become draining patterns."], ["A way forward", "Identify early signals, words for boundaries and criteria for closeness or distance."]],
  },
  ja: {
    title: "繰り返す場面（任意）",
    person: "お相手の呼び名", relationship: "あなたとの関係", scene: "繰り返される場面", myResponse: "そのときのあなたの反応", theirResponse: "実際に見たお相手の行動", wish: "今回の相談で整理したいこと",
    personHint: "例：A、昔からの友人", relationshipHint: "例：恋人、元恋人、家族、同僚", sceneHint: "どんなことが繰り返され、どのように感じますか？", myResponseHint: "そのとき何を言い、どう行動しますか？", theirResponseHint: "気持ちを推測するより、実際の言葉や行動を書いてください。", wishHint: "例：境界線の伝え方、距離を置く基準",
    guideTitle: "結び目を知り、糸口を探す", guideText: "生まれ持った傾向を決まった運命ではなく、関係を理解する手がかりとして読みます。",
    steps: [["あなたの傾向", "計算の根拠から、強みと揺れやすい点を見ます。"], ["繰り返される流れ", "惹かれ合い、責任の抱え込み、回避がどんな場面で負担になるかを整理します。"], ["ほどくための糸口", "初期のサインや境界線の伝え方、距離を考える基準を整理します。"]],
  },
};

export function KarmaRelationshipFields({ value, onChange, locale, disabled }: { value: RelationshipContext; onChange: (value: RelationshipContext) => void; locale: string; disabled?: boolean }) {
  const text = locale === "ko" ? copy.ko : locale === "ja" ? copy.ja : copy.en;
  const fields: { key: keyof RelationshipContext; limit: number; hint: string; multiline?: boolean }[] = [
    { key: "person", limit: 60, hint: text.personHint }, { key: "relationship", limit: 80, hint: text.relationshipHint },
    { key: "myResponse", limit: 300, hint: text.myResponseHint, multiline: true },
    { key: "theirResponse", limit: 300, hint: text.theirResponseHint, multiline: true }, { key: "wish", limit: 240, hint: text.wishHint, multiline: true },
  ];
  return <fieldset className={styles.fields} disabled={disabled}>
    <legend>{text.title}</legend><p>{karmaModeCopy(locale).context}</p>
    <label className={styles.grid}>
      <span className={styles.wide}>{text.scene}</span>
      <textarea className={styles.wide} name="relationship-scene" rows={3} maxLength={500} value={value.scene} placeholder={text.sceneHint} onChange={event => onChange({ ...value, scene: event.target.value })} />
    </label>
    <details className={styles.extra}>
    <summary>{karmaModeCopy(locale).more}</summary>
    <div className={styles.grid}>{fields.map(({ key, limit, hint, multiline }) => <label key={key} className={key === "wish" ? styles.wide : undefined}>
      <span>{text[key]}</span>
      {multiline ? <textarea name={`relationship-${key}`} value={value[key]} maxLength={limit} rows={3} placeholder={hint} onChange={event => onChange({ ...value, [key]: event.target.value })} />
        : <input name={`relationship-${key}`} value={value[key]} maxLength={limit} placeholder={hint} onChange={event => onChange({ ...value, [key]: event.target.value })} />}
    </label>)}</div>
    </details>
  </fieldset>;
}

export function KarmaRelationshipGuide({ locale }: { locale: string }) {
  const text = locale === "ko" ? copy.ko : locale === "ja" ? copy.ja : copy.en;
  return <div className={styles.guide}>
    <img {...serviceArtwork("karma-destiny-ai")} sizes="(max-width: 780px) 90vw, 640px" width={1536} height={1024} alt="" loading="lazy" />
    <h3>{text.guideTitle}</h3><p>{text.guideText}</p>
    <ol>{text.steps.map(([title, description]) => <li key={title}><strong>{title}</strong><p>{description}</p></li>)}</ol>
  </div>;
}
