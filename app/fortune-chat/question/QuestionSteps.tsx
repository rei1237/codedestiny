"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { DestinyProfileCard } from "@/app/_lib/profile-card-storage";
import ProfileForm, { type ProfileInputDraft } from "@/app/yeongnyangi/_components/ProfileForm";
import { profileKey, type useProfiles } from "@/app/yeongnyangi/_lib/use-profiles";
import { ONE_QUESTION_PLANS, ONE_QUESTION_PLAN_IDS, type OneQuestionPlan } from "@/worker/yeongnyangi/fortune/ask/one-question";
import type { ChatConsultation, ChatDomain } from "../consultation-api";
import { BIRTH_GAP_LABEL, DOMAINS, PERIODS, TOPICS, checkQuestion, missingInputs, supportsPeriod, type Period, type TopicId } from "./question-order";
import { Art, planPrice, planSize, planStories } from "./QuestionIntro";
import styles from "./question.module.css";

export type QuestionForm = { topic: TopicId | null; question: string; period: Period; options: string; constraints: string; domain: ChatDomain; plan: OneQuestionPlan };
type Change = (patch: Partial<QuestionForm>) => void;

/** 단계가 바뀌면 제목으로 초점을 옮기고 맨 위에서 시작한다. */
function Head({ at, total, children, lead }: { at?: number; total?: number; children: ReactNode; lead?: ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); title.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className={styles.head}>
      {at && total ? <p className={styles.eyebrow}>{total}단계 중 {at}단계</p> : null}
      <h1 ref={title} tabIndex={-1}>{children}</h1>
      {lead ? <p>{lead}</p> : null}
    </div>
  );
}

const FIELD = { topic: "yeoni-topic-love", question: "yeoni-question", options: "yeoni-options", constraints: "yeoni-constraints" } as const;

export function QuestionStep({ form, total, onChange, onNext }: { form: QuestionForm; total: number; onChange: Change; onNext: () => void }) {
  const [tried, setTried] = useState(false);
  // 적는 중에는 고쳐 달라고 하지 않는다. 입력칸을 벗어난 뒤에만 좁히기를 권한다.
  const [settled, setSettled] = useState(Boolean(form.question));
  const topic = TOPICS.find((item) => item.id === form.topic);
  const check = useMemo(() => checkQuestion({ ...form, topic: form.topic || "self" }), [form]);
  const missing = form.topic ? check.gaps[0] : "topic";
  const shows = (field: keyof typeof FIELD) => tried && (field === "topic" ? !form.topic : check.gaps.includes(field));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true); setSettled(true);
    if (check.safety) return;
    if (missing) document.getElementById(FIELD[missing])?.focus();
    else onNext();
  };
  return (
    <form className={styles.step} onSubmit={submit} noValidate>
      <Head at={1} total={total} lead="가장 마음에 걸리는 이야기 하나만 골라 주세요.">어떤 질문을 품고 오셨나요?</Head>

      <fieldset className={styles.topics} aria-describedby={shows("topic") ? "yeoni-topic-error" : undefined}>
        <legend>주제</legend>
        <div>
          {TOPICS.map((item) => (
            <label key={item.id} data-on={form.topic === item.id || undefined}>
              <input id={`yeoni-topic-${item.id}`} type="radio" name="yeoni-topic" checked={form.topic === item.id} onChange={() => onChange({ topic: item.id })} />
              <Art name={`topic-${item.id}`} widths={[160, 320]} width={320} height={320} sizes="(min-width: 760px) 96px, 80px" />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
        {shows("topic") && <p id="yeoni-topic-error" className={styles.error}>질문의 주제를 하나 골라 주세요.</p>}
      </fieldset>

      {topic && (
        <div className={styles.examples}>
          <p id="yeoni-examples">이렇게 물어보는 분이 많아요</p>
          <ul aria-labelledby="yeoni-examples">
            {topic.examples.map((example) => <li key={example}><button type="button" onClick={() => { onChange({ question: example }); setSettled(true); }}>{example}</button></li>)}
          </ul>
        </div>
      )}

      <div className={styles.field}>
        <label htmlFor={FIELD.question}>질문</label>
        <textarea id={FIELD.question} rows={4} maxLength={1000} value={form.question} placeholder="예: 지금 회사를 옮겨도 될까요?"
          aria-invalid={shows("question") || undefined} aria-describedby={shows("question") ? "yeoni-question-error" : undefined}
          onChange={(event) => onChange({ question: event.target.value })} onBlur={() => setSettled(true)} />
        {shows("question") && <p id="yeoni-question-error" className={styles.error}>궁금한 것을 한 문장으로 적어 주세요.</p>}
      </div>

      {check.safety ? <p className={styles.notice} role="alert">{check.safety}</p> : <>
        {settled && form.question.trim() && check.notes.length > 0 && (
          <div className={styles.refine}>
            {check.notes.map((note) => <p key={note}>{note}</p>)}
            {check.suggestions.length > 0 && <ul>{check.suggestions.map((item) => <li key={item.text}><button type="button" onClick={() => onChange({ question: item.text })}>{item.text}</button></li>)}</ul>}
          </div>
        )}
        {form.topic && check.switchedTo && <p className={styles.quiet} role="status">질문에 맞춰 {check.switchedTo} 이야기로 볼게요.</p>}

        <fieldset className={styles.choices}>
          <legend>언제까지의 이야기인가요?</legend>
          <div>
            {PERIODS.map((period) => (
              <label key={period.id} data-on={form.period === period.id || undefined}>
                <input type="radio" name="yeoni-period" checked={form.period === period.id} onChange={() => onChange({ period: period.id })} /><span>{period.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {check.needsDetails && <>
          <div className={styles.field}>
            <label htmlFor={FIELD.options}>고민 중인 선택지</label>
            <input id={FIELD.options} maxLength={600} value={form.options} placeholder="예: 남는다 / 옮긴다" aria-invalid={shows("options") || undefined} aria-describedby={shows("options") ? "yeoni-options-error" : undefined} onChange={(event) => onChange({ options: event.target.value })} />
            {!form.options && <button type="button" className={styles.small} onClick={() => onChange({ options: "아직 정한 선택지 없음" })}>아직 없어요</button>}
            {shows("options") && <p id="yeoni-options-error" className={styles.error}>견주고 있는 선택지를 적거나 “아직 없어요”를 눌러 주세요.</p>}
          </div>
          <div className={styles.field}>
            <label htmlFor={FIELD.constraints}>꼭 지켜야 할 조건</label>
            <input id={FIELD.constraints} maxLength={600} value={form.constraints} placeholder="예: 생활비, 이사 시기" aria-invalid={shows("constraints") || undefined} aria-describedby={shows("constraints") ? "yeoni-constraints-error" : undefined} onChange={(event) => onChange({ constraints: event.target.value })} />
            {!form.constraints && <button type="button" className={styles.small} onClick={() => onChange({ constraints: "특별히 없음" })}>없어요</button>}
            {shows("constraints") && <p id="yeoni-constraints-error" className={styles.error}>지켜야 할 조건을 적거나 “없어요”를 눌러 주세요.</p>}
          </div>
        </>}
        <button type="submit" className={styles.primary}>다음</button>
      </>}
    </form>
  );
}

const DOMAIN_ART: Record<ChatDomain, string> = {
  saju: "/images/consultation/saju-yeoni-entry-v2-640.webp", ziwei: "/images/consultation/ziwei-yeoni-entry-v1-640.webp", vedic: "/images/consultation/vedic-yeoni-entry-v1-640.webp",
  astrology: "/images/consultation/astrology-yeoni-entry-v1-640.webp", sukuyo: "/images/consultation/sukuyo-yeoni-entry-v1-640.webp", tarot: "/images/fortune-chat/yeoni/tarot-640.webp",
};

export function DomainStep({ form, total, onChange, onNext }: { form: QuestionForm; total: number; onChange: Change; onNext: () => void }) {
  const [open, setOpen] = useState(form.domain !== "saju");
  const fits = supportsPeriod(form.domain, form.period);
  const card = (domain: (typeof DOMAINS)[number]) => {
    const available = supportsPeriod(domain.id, form.period);
    return (
      <label key={domain.id} className={styles.domain} data-domain={domain.id} data-on={form.domain === domain.id || undefined} data-off={!available || undefined}>
        <input type="radio" name="yeoni-domain" checked={form.domain === domain.id} disabled={!available} onChange={() => onChange({ domain: domain.id })} />
        <picture><img src={DOMAIN_ART[domain.id]} width={640} height={427} alt="" loading="lazy" decoding="async" /></picture>
        <span className={styles.domainText}>
          <strong>{domain.name}{domain.id === "saju" && <em>추천</em>}</strong>
          <span>{domain.hint}</span>
          <small>{available ? `필요한 것: ${domain.needs}` : "3년 흐름은 사주, 자미두수, 베다 점성술에서 볼 수 있어요."}</small>
        </span>
      </label>
    );
  };
  return (
    <form className={styles.step} onSubmit={(event) => { event.preventDefault(); if (fits) onNext(); }}>
      <Head at={2} total={total} lead="잘 모르겠다면 사주로 보셔도 충분해요.">어떤 운세로 살펴볼까요?</Head>
      <fieldset className={styles.domains}>
        <legend className={styles.sr}>운세</legend>
        {card(DOMAINS[0])}
        {open ? <div className={styles.moreDomains}>{DOMAINS.slice(1).map(card)}</div>
          : <button type="button" className={styles.secondary} onClick={() => setOpen(true)}>다른 방법으로 보기</button>}
      </fieldset>
      {!fits && <p className={styles.error} role="alert">3년 흐름은 사주, 자미두수, 베다 점성술에서 볼 수 있어요. 운세를 다시 골라 주세요.</p>}
      <button type="submit" className={styles.primary} disabled={!fits}>다음</button>
    </form>
  );
}

const CALENDAR: Record<string, string> = { lunar: "음력", lunar_leap: "음력 윤달" };
/** 고른 프로필을 사람이 읽는 한 줄로. */
export function birthLine(profile: DestinyProfileCard): string {
  const [year, month, day] = String(profile.birthDate || "").split("-").map(Number);
  const unknown = profile.timeUnknown || profile.birthTimeUnknown || profile.noBirthTime || !profile.birthTime;
  return [CALENDAR[String(profile.calendarType || profile.calType || "")] || "양력", year ? `${year}년 ${month}월 ${day}일` : "생년월일 없음", unknown ? "시간 모름" : String(profile.birthTime).slice(0, 5)].join(" · ");
}

export function BirthStep({ domain, total, profiles, birthDraft, onDraftUsed, onSaju, onLogin, onNext }: {
  domain: ChatDomain; total: number; profiles: ReturnType<typeof useProfiles>; birthDraft?: ProfileInputDraft; onDraftUsed: () => void; onSaju: () => void; onLogin: (draft?: ProfileInputDraft) => void; onNext: () => void;
}) {
  const [editing, setEditing] = useState<"" | "new" | "edit">(birthDraft ? "new" : "");
  const chosen = profiles.profiles.find((item) => profileKey(item) === profiles.profileId) || null;
  const gaps = chosen ? missingInputs(domain, chosen) : [];
  const name = DOMAINS.find((item) => item.id === domain)?.name || "";
  const empty = !profiles.loading && !profiles.profiles.length;
  const saved = (profile: DestinyProfileCard) => {
    profiles.saved(profile);
    onDraftUsed();
    setEditing("");
    if (!missingInputs(domain, profile).length) onNext();
  };
  return (
    <div className={styles.step}>
      <Head at={3} total={total} lead={`${name}에 필요한 것: ${DOMAINS.find((item) => item.id === domain)?.needs || ""}`}>누구의 이야기인가요?</Head>
      {profiles.loading && <p className={styles.quiet} role="status">저장해 둔 생일을 찾고 있어요.</p>}
      {profiles.error && !profiles.guest && <p className={styles.error} role="alert">{profiles.error}</p>}

      {!editing && profiles.profiles.length > 0 && <>
        <fieldset className={styles.people}>
          <legend className={styles.sr}>저장한 생일</legend>
          {profiles.profiles.map((profile) => {
            const id = profileKey(profile);
            return (
              <label key={id} data-on={profiles.profileId === id || undefined}>
                <input type="radio" name="yeoni-person" checked={profiles.profileId === id} onChange={() => profiles.select(id)} />
                <span><strong>{profile.name || "이름 없음"}</strong><small>{birthLine(profile)}</small></span>
              </label>
            );
          })}
        </fieldset>
        {chosen && gaps.length > 0 && (
          <div className={styles.notice} role="status">
            <p>{name}에는 {gaps.map((gap) => BIRTH_GAP_LABEL[gap]).join(", ")}이 더 필요해요.</p>
            <div className={styles.row}>
              <button type="button" className={styles.secondary} onClick={() => setEditing("edit")}>빠진 칸 채우기</button>
              {domain !== "saju" && !missingInputs("saju", chosen).length && <button type="button" className={styles.secondary} onClick={onSaju}>사주로 볼래요</button>}
            </div>
          </div>
        )}
        <button type="button" className={styles.small} onClick={() => setEditing("new")}>다른 사람의 생일 넣기</button>
        <button type="button" className={styles.primary} disabled={!chosen || gaps.length > 0} onClick={onNext}>다음</button>
      </>}

      {(editing || empty) && (
        <div className={styles.birthForm}>
          {profiles.guest && <p className={styles.quiet}>저장할 때 로그인해요. 적은 내용은 로그인 뒤에 그대로 이어져요.</p>}
          <ProfileForm key={editing === "edit" && chosen ? profileKey(chosen) : "new"} surface="paper" voice="honorific" onSaved={saved}
            editProfile={editing === "edit" && chosen ? chosen : undefined} initialDraft={editing === "edit" ? undefined : birthDraft} onLoginDraft={onLogin} onLogin={() => onLogin()} />
          {profiles.profiles.length > 0 && <button type="button" className={styles.secondary} onClick={() => setEditing("")}>저장한 생일로 돌아가기</button>}
        </div>
      )}
    </div>
  );
}

/** 결제 전에 알리는 조건. 결제 버튼 바로 위에 둔다. */
function Terms() {
  return (
    <div className={styles.terms}>
      <p>한 번 결제로 이 질문의 답을 받아요. 정기 결제가 아니에요. 끝내 완성하지 못하면 결제한 금액을 모두 돌려드려요. <Link href="/refund-policy/" prefetch={false}>환불 기준</Link></p>
      <p>질문과 생년월일은 답을 만드는 데 쓰고, 결과는 당신의 보관함에 저장해요. <Link href="/privacy/" prefetch={false}>개인정보 안내</Link></p>
    </div>
  );
}

const CHECKING_TITLE = "결제 결과를 확인하고 있어요";
const CHECKING_LEAD = "적어 둔 질문은 그대로 있어요. 확인이 끝나면 바로 답을 쓰기 시작해요.";
export type PayState = { busy: boolean; notice: string; locked: boolean; onCheck: () => void };
/** 결제 단계의 안내. 결제됐을 수 있으면(locked) 결제 버튼 대신 확인 버튼을 준다. */
function PayAction({ pay, label, onPay }: { pay: PayState; label: string; onPay: () => void }) {
  const main = useRef<HTMLButtonElement>(null);
  const wasBusy = useRef(false);
  // 결제창을 키보드로 닫으면 초점이 문서 처음으로 빠진다. 누르던 자리로 돌려준다.
  useEffect(() => {
    if (wasBusy.current && !pay.busy && document.activeElement === document.body) main.current?.focus({ preventScroll: true });
    wasBusy.current = pay.busy;
  }, [pay.busy]);
  return <>
    <div role="status" aria-live="polite">{pay.notice && <p className={styles.notice}>{pay.notice}</p>}</div>
    {pay.locked ? (
      <div className={styles.row}>
        <button ref={main} type="button" className={styles.primary} disabled={pay.busy} onClick={pay.onCheck}>결제 상태 확인하기</button>
        <Link className={styles.secondary} href="/records/" prefetch={false}>보관함 열기</Link>
      </div>
    ) : <button ref={main} type="button" className={styles.primary} disabled={pay.busy} aria-busy={pay.busy || undefined} onClick={onPay}>{pay.busy ? "잠시만 기다려 주세요" : label}</button>}
  </>;
}

export function ConfirmStep({ form, total, person, pay, closed, onEdit, onChange, onPay }: {
  form: QuestionForm; total: number; person: DestinyProfileCard | null; pay: PayState; closed: boolean; onEdit: (step: number) => void; onChange: Change; onPay: () => void;
}) {
  const tarot = form.domain === "tarot";
  const price = planPrice(form.domain, form.plan);
  const rows: [string, string, number][] = [
    ["질문", form.question.trim(), 1], ["시기", PERIODS.find((period) => period.id === form.period)?.label || "", 1], ["운세", DOMAINS.find((item) => item.id === form.domain)?.name || "", 2],
    ...(tarot ? [] : [["생일", person ? `${person.name || "이름 없음"}\n${birthLine(person)}` : "생일을 골라 주세요", 3] as [string, string, number]]),
  ];
  return (
    <div className={styles.step}>
      <Head at={total} total={total} lead={pay.locked ? CHECKING_LEAD : "맞게 적혔는지 한 번 보고, 원하는 분량을 골라 주세요."}>{pay.locked ? CHECKING_TITLE : "이 질문으로 답을 쓸게요"}</Head>
      <dl className={styles.summary}>
        {rows.map(([label, value, step]) => <div key={label}><dt>{label}</dt><dd>{value}</dd><button type="button" className={styles.small} disabled={pay.busy || pay.locked} onClick={() => onEdit(step)}>고치기<span className={styles.sr}> {label}</span></button></div>)}
      </dl>
      <fieldset className={styles.plans}>
        <legend>분량</legend>
        {ONE_QUESTION_PLAN_IDS.map((plan) => (
          <label key={plan} data-on={form.plan === plan || undefined}>
            <input type="radio" name="yeoni-plan" checked={form.plan === plan} disabled={pay.busy || pay.locked} onChange={() => onChange({ plan })} />
            <span><strong>{ONE_QUESTION_PLANS[plan].name}<b>{planPrice(form.domain, plan)}</b></strong><span>{planSize(plan)}</span><small>{planStories(plan)}</small></span>
          </label>
        ))}
      </fieldset>
      <Terms />
      {closed ? <p className={styles.notice} role="status">새 질문은 잠시 쉬고 있어요. 이미 산 상담은 보관함에서 그대로 볼 수 있어요.</p> : <>
        {tarot && <p className={styles.quiet}>카드를 먼저 뽑고, 결제는 그다음에 해요.</p>}
        <PayAction pay={pay} label={tarot ? "카드 뽑기" : `${price} 결제하고 답 받기`} onPay={onPay} />
      </>}
    </div>
  );
}

const ORDER_WORDS = ["첫 번째", "두 번째", "세 번째", "네 번째", "다섯 번째", "여섯 번째", "일곱 번째", "여덟 번째", "아홉 번째", "열 번째"];

export function TarotDraw({ row, busy, notice, onDraw }: { row: ChatConsultation; busy: boolean; notice: string; onDraw: (body: { picks: number[] } | { auto: true }) => void }) {
  const [picks, setPicks] = useState<number[]>([]);
  const spread = row.tarotSpread;
  const positions = useMemo(() => [...(spread?.positions || [])].sort((a, b) => a.drawOrder - b.drawOrder), [spread]);
  const count = spread?.cardCount || positions.length;
  const next = positions[picks.length];
  const toggle = (slot: number) => setPicks((current) => (current.includes(slot) ? current.filter((item) => item !== slot) : current.length < count ? [...current, slot] : current));
  return (
    <div className={styles.step}>
      <Head lead={<>질문을 떠올리며 {count}장을 골라 주세요. 결제는 카드를 뽑은 다음에 해요.</>}>마음이 가는 카드를 뽑아 주세요</Head>
      <p className={styles.drawPrompt} role="status">{next ? <><strong>{ORDER_WORDS[picks.length] || `${picks.length + 1}번째`} 카드: {next.label}</strong><span>{next.question}</span></> : <strong>{count}장을 모두 골랐어요.</strong>}</p>
      <div className={styles.row}>
        <button type="button" className={styles.secondary} disabled={busy} onClick={() => onDraw({ auto: true })}>연이에게 맡기기</button>
        {picks.length > 0 && <button type="button" className={styles.secondary} disabled={busy} onClick={() => setPicks([])}>다시 고르기</button>}
      </div>
      <div className={styles.deck} role="group" aria-label={`뒤집어 놓은 카드 ${spread?.deckSize || 78}장`}>
        {Array.from({ length: spread?.deckSize || 78 }, (_, slot) => {
          const order = picks.indexOf(slot);
          return <button key={slot} type="button" aria-pressed={order >= 0} aria-label={`${slot + 1}번 카드${order >= 0 ? `, ${ORDER_WORDS[order] || `${order + 1}번째`}로 고름` : ""}`} disabled={busy || (order < 0 && picks.length >= count)} onClick={() => toggle(slot)}>{order >= 0 ? order + 1 : ""}</button>;
        })}
      </div>
      <div role="status">{notice && <p className={styles.notice}>{notice}</p>}</div>
      <button type="button" className={styles.primary} disabled={busy || picks.length !== count} onClick={() => onDraw({ picks })}>이 카드로 정하기</button>
    </div>
  );
}

/** 주문은 있고 결제만 남은 상담. 주소로 다시 열었거나 타로 카드를 뽑은 뒤에 보인다. */
export function PayPanel({ row, pay, onPay }: { row: ChatConsultation; pay: PayState; onPay: () => void }) {
  const cards = row.tarotSpread?.drawn ? row.tarotSpread : null;
  const price = `${row.product.priceKRW.toLocaleString("ko-KR")}원`;
  return (
    <div className={styles.step}>
      <Head lead={pay.locked ? CHECKING_LEAD : cards ? "고른 카드는 이 상담에 그대로 묶어 두었어요." : "적어 둔 질문이 그대로 남아 있어요."}>{pay.locked ? CHECKING_TITLE : cards ? "카드를 잘 받았어요" : "결제하면 답을 쓰기 시작해요"}</Head>
      <dl className={styles.summary}>
        <div><dt>질문</dt><dd>{row.consultation?.question}</dd></div>
        <div><dt>상담</dt><dd>{row.product.name}</dd></div>
        {cards && <div><dt>카드</dt><dd>{[...cards.positions].sort((a, b) => a.readOrder - b.readOrder).map((position) => position.label).join(", ")}</dd></div>}
        <div><dt>금액</dt><dd>{price}</dd></div>
      </dl>
      <Terms />
      <PayAction pay={pay} label={`${price} 결제하고 답 받기`} onPay={onPay} />
    </div>
  );
}
