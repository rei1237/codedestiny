"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import "@/styles/profile-pet.css";
import { petSpriteMarkup } from "@/js/core/profile-pet-card.mjs";
import { trackEvent } from "@/lib/analytics";
import { HONEY_EXCHANGE } from "@/lib/payment/honey-exchange-policy.mjs";
import { invalidateProfileCache } from "@/app/_lib/user-session-cache";
import DiaryMoodPicker from "@/app/diary/_components/DiaryMoodPicker";
import DiaryRecordCard from "@/app/diary/_components/DiaryRecordCard";
import { DIARY_SAVE_FAILED_TEXT, useDiarySaveFailed } from "@/app/diary/_components/DiaryStoreProvider";
import { DAILY_CARD_TITLE, WEEKDAY_LABELS, cheerLine, monthCalendar, streakGaugeCount, streakRunReward } from "./daily-progress.mjs";
import { useDailyJourney, type DailyJourney, type HoneyRules, type JourneyHoney, type JourneySurface } from "./useDailyJourney";
import yehwa from "../ServiceIntroSection.module.css";
import masks from "../service-intro/yehwaIntroMasks.generated.module.css";
import styles from "./daily-card.module.css";
import { useImageAlt } from "@/lib/i18n/useImageAlt";

export const CARD_MANAGE_HREF = "/ggulggul/?action=dpOpenList";
export const PET_MANAGE_HREF = CARD_MANAGE_HREF + "&petEntry=my";
const LOGIN_RETURN_HASH = "#daily-home-title";
const HONEY_DROP = "/images/fortune-tea-house/honey-drop-jewel-96-v1.webp";
const HONEY_JAR = "/images/fortune-tea-house/honey-jar-bonus-v1.webp";
function ExchangeLinks({ balance }: { balance?: number }) {
  return <div className={styles.profileActions}>
    {balance !== undefined && balance < HONEY_EXCHANGE.drops && <span>다음 교환까지 {HONEY_EXCHANGE.drops - balance}방울</span>}
    <Link className={styles.ghost} href="/points/#honey-exchange" prefetch={false}>꿀방울 교환소 보기</Link>
    <Link className={styles.ghost} href="/points/#honey-comic" prefetch={false}>적립 방법 보기</Link>
  </div>;
}
const MAX_GAUGE = 14;

function loginHref(surface: JourneySurface) {
  return surface === "home" ? "/login/?next=%2F%23daily-home-title" : "/login/?next=%2Fdiary%2F%23daily-home-title";
}

function HoneyIcon({ size = 24, jar = false }: { size?: number; jar?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={jar ? HONEY_JAR : HONEY_DROP} width={size} height={size} alt="" loading="lazy" decoding="async" />;
}

/** 메인과 My는 같은 선택 카드의 저장된 다마고치·외형·돌봄 상태를 보여 준다. */
function ProfileHeader({ journey }: { journey: DailyJourney }) {
  const { status, profile, progress, portrait, portraitFailed } = journey;
  const [editing, setEditing] = useState(false);
  const [frameStatus, setFrameStatus] = useState<"loading" | "ready" | "error">("loading");
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreTrigger = useRef(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const retry = useRef(journey.retry);
  useEffect(() => { retry.current = journey.retry; }, [journey.retry]);
  useEffect(() => {
    if (!editing) return;
    restoreTrigger.current = true;
    closeButton.current?.focus();
    const timer = window.setTimeout(() => setFrameStatus("error"), 25000);
    // 🔴 편집기(js/destiny-profile.js)와 맞춘 메시지 이름이라 바꾸지 않는다.
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== "cd:forest-card") return;
      window.clearTimeout(timer);
      if (event.data.state === "saved") trackEvent("daily_home_card_saved", { surface: journey.surface });
      switch (event.data.state) {
        case "ready": setSaving(false); setFrameStatus("ready"); break;
        case "busy": setSaving(true); break;
        case "error": setFrameStatus("error"); break;
        case "saved":
        case "closed":
          setSaving(false); setEditing(false);
          invalidateProfileCache("forest-card-saved");
          retry.current();
          break;
      }
    }
    window.addEventListener("message", receive);
    return () => { window.clearTimeout(timer); window.removeEventListener("message", receive); };
  }, [editing, attempt, journey.surface]);
  const unavailable = status === "error" || (status === "ready" && journey.profileStatus === "error");
  const loading = status === "loading" || (status === "ready" && journey.profileStatus === "loading");
  useEffect(() => {
    if (!editing && !loading && !saving && restoreTrigger.current) {
      restoreTrigger.current = false;
      trigger.current?.focus({ preventScroll: true });
    }
  }, [editing, loading, saving]);
  const example = status === "guest" || (status === "ready" && !profile && !loading && !unavailable);
  const companion = !example && !loading && !unavailable ? portrait?.pet : null;
  const name = example ? "프로필 카드 예시" : profile ? `${profile.name || "나의"} 카드` : "내 프로필 카드";
  const ratio = progress ? Math.min(100, Math.round((progress.currentLevelExp / Math.max(1, progress.nextLevelExp)) * 100)) : 0;
  return <div className={styles.profile} data-daily-profile={example ? "example" : profile?.id || profile?.profileId}>
    <div className={styles.profileHead}>
      <span className={styles.portrait}>
        {companion ? <span className={styles.profilePet} dangerouslySetInnerHTML={{ __html: petSpriteMarkup(companion) }} /> :
          example || (!loading && !unavailable && !portraitFailed && portrait) ? <span className={styles.profileEgg} role="img" aria-label="아직 부화하지 않은 달빛 알" /> :
          <span className={styles.portraitStatus} role="status">{loading ? "확인 중" : "다시 확인"}</span>}
        {progress && <b className={styles.level}>Lv.{progress.currentLevel}</b>}
      </span>
      <div className={styles.identity}>
        <strong>{name}</strong>
        {example ? <small>로그인하고 나만의 알을 부화해요.<br />마이 프로필에서 같은 친구를 만나요.</small> : portrait ?
          <small>{companion ? companion.name : "아직 부화 전인 나의 친구"}<br />{portrait.ganji} · {portrait.element}</small> :
          <small role="status">{loading ? "카드를 확인하고 있어요." : "캐릭터를 불러오지 못했어요."}</small>}
        {companion && <small className={styles.petState} data-pet-affection={companion.affection} data-pet-fed={companion.fed} data-pet-played={companion.played}>친밀도 {companion.affection} · {companion.fed ? "먹이 완료" : "먹이 기다리는 중"} · {companion.played ? "놀이 완료" : "놀이 기다리는 중"}</small>}
        {progress && <div className={styles.xp}>
          <div className={styles.xpTrack} role="progressbar" aria-label="다음 레벨까지의 경험치" aria-valuemin={0} aria-valuemax={Math.max(1, progress.nextLevelExp)} aria-valuenow={progress.currentLevelExp}><span className={styles.xpFill} style={{ width: `${ratio}%` }} /></div>
          <small>{progress.currentLevelExp} / {progress.nextLevelExp} XP</small>
        </div>}
        <div className={styles.profileActions}>
          {status === "ready" && profile && !loading && !unavailable && <a className={styles.solid} href={PET_MANAGE_HREF}>{companion ? "나의 캐릭터 돌보기" : "나의 정원 열기"} <ArrowRight size={15} aria-hidden="true" /></a>}
          {status !== "guest" && <button type="button" ref={trigger} className={styles.ghost} aria-expanded={editing} aria-disabled={loading || saving}
            onClick={() => {
              if (loading || saving) return;
              if (unavailable) { journey.retry(); return; }
              setFrameStatus("loading"); setEditing(!editing);
            }}>{unavailable ? "카드 다시 불러오기" : profile ? "카드 바꾸기" : "첫 카드 만들기"}</button>}
          {portraitFailed && !loading && !unavailable && <button type="button" className={styles.ghost} onClick={journey.retry}>캐릭터 다시 불러오기</button>}
          {status === "guest" && <a className={styles.ghost} href={loginHref(journey.surface)} onClick={() => trackEvent("daily_home_card_login", { surface: journey.surface })}>가입하고 카드 만들기 <ArrowRight size={15} aria-hidden="true" /></a>}
        </div>
      </div>
    </div>
    {editing && <section className={styles.cardEditor} aria-label="프로필 카드 편집">
      <button ref={closeButton} type="button" disabled={saving} onClick={() => setEditing(false)}>{saving ? "카드 저장 중" : "출석부로 돌아가기"}</button>
      {frameStatus === "loading" && <p role="status">프로필 카드를 펼치고 있어요.</p>}
      {frameStatus === "error" && <button type="button" onClick={() => { setFrameStatus("loading"); setAttempt(i => i + 1); }}>카드 다시 불러오기</button>}
      <iframe key={attempt} ref={frame} title="프로필 카드 작성과 선택" hidden={frameStatus !== "ready"}
        src={CARD_MANAGE_HREF + "&forestCard=" + (profile ? "select" : "create")} />
    </section>}
  </div>;
}

/** 꿀단지 잔액과 연속 출석 게이지. 마지막 칸이 보너스 꿀단지다. 숫자는 전부 서버 값이다. */
function HoneyStatus({ journey }: { journey: DailyJourney }) {
  const imgAlt = useImageAlt();
  const { honey, status, rules } = journey;
  const total = Math.min(Math.max(1, rules?.streakEvery || 5), MAX_GAUGE);
  const filled = honey ? streakGaugeCount(honey.streak, honey.streakEvery, honey.attended) : 0;
  const eventBalance = honey?.eventBalance;
  const { exchange } = journey;
  const available = exchange?.eventConsultations?.some(offer => offer.maxQuantity > 0);
  return <section className={styles.reward} aria-label="출석과 꿀방울 혜택">
    <div className={styles.rewardHero}>
      <div>
        {honey && honey.streak > 0 && <b>{honey.streak}일 연속 출석</b>}
        <h3>{honey?.attended ? honey.awarded ? `오늘 ${honey.rewarded}방울 받았어요` : "오늘 출석을 마쳤어요" : "출석하고 꿀방울을 모아요"}</h3>
        {rules && <span>{honey?.attended && honey.nextBonusIn === 1 && rules.attendanceEvery === 1
          ? `내일은 총 ${1 + rules.streakBonus}방울`
          : `${rules.streakEvery}일마다 보너스 ${rules.streakBonus}방울`}</span>}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/consultation/saju-yeoni-neo-joint-v1-640.webp" width="640" height="427" alt={imgAlt("yeoniNeoReadingBook", "책을 함께 보는 연이와 네오")} loading="lazy" />
    </div>
    <div className={styles.honey}>
    <div className={styles.jar}>
      <HoneyIcon size={48} jar />
      <span>내 꿀단지<strong data-daily-balance>{status === "ready" && honey ? `${honey.balance}방울` : status === "guest" ? "로그인 후 확인" : status === "error" ? "확인하지 못했어요" : "확인 중"}</strong></span>
    </div>
    <div className={styles.streak}>
      <ol className={styles.gauge} aria-label={honey ? `연속 출석 ${honey.streak}일, 다음 보너스까지 ${honey.nextBonusIn}일` : "연속 출석 게이지"}>
        {Array.from({ length: total }, (_, index) => {
          const isJar = index === total - 1;
          const today = honey?.attended ? filled - 1 : filled;
          return <li key={index} data-filled={index < filled || undefined} data-jar={isJar || undefined}
            data-just-filled={(honey?.awarded && index === filled - 1) || undefined}>
            <span>{honey && index === today ? '오늘' : honey && index === today + 1 ? '내일' : `${index + 1}일`}</span>
            <b>{index < filled ? '✓' : isJar && rules ? `+${rules.streakBonus + (rules.attendanceEvery === 1 ? 1 : 0)}` : '·'}</b>
          </li>;
        })}
      </ol>
      {honey && <small>{filled >= total && honey.attended ? `보너스 ${honey.streakBonus}방울을 받았어요.` : `다음 보너스까지 ${honey.nextBonusIn}일`}</small>}
    </div>
    </div>
    <details>
      <summary>꿀방울은 어떻게 모으나요?</summary>
      <p>{attendLine(rules)}. {rules && `${rules.streakEvery}일 연속 출석할 때마다 ${rules.streakBonus}방울을 더 받아요. `}하루를 쉬면 연속 출석은 다시 시작해요.</p>
      <p>같은 반려동물에게 먹이를 주고 함께 놀면 하루 한 방울을 받아요. 로그인 후 연이 찻집에서 상담 결과를 받을 때도 한 방울씩 쌓여요.</p>
    </details>
    <div className={styles.benefit}>
      {!!honey?.legacyBalance && <p>이벤트 {honey.eventBalance}방울 · 기존 {honey.legacyBalance}방울</p>}
      <strong>꿀방울 {HONEY_EXCHANGE.drops}방울 → <span>이벤트 월정석 {HONEY_EXCHANGE.stones}개</span></strong>
      {eventBalance !== undefined && eventBalance < HONEY_EXCHANGE.drops && <p>다음 교환까지 {HONEY_EXCHANGE.drops - eventBalance}방울</p>}
      {exchange && exchange.maxPercent && <p>{exchange.minimumPrice.toLocaleString("ko-KR")}원 이상 대상 상담 <b>최대 {exchange.maxPercent}% 할인</b></p>}
      {available && exchange ? <p>영냥이 웹 원화 단건 결제 · 교환일부터 {Math.floor(exchange.ttlMs / 86400000)}일간 사용</p>
        : exchange === undefined ? <p role="status">대상 상담 확인 중</p>
        : !exchange ? <p>교환소에서 대상 상담을 다시 확인해 주세요.</p>
        : <p>지금은 할인 가능한 상담이 없어요. 꿀방울은 그대로 남고 계속 모을 수 있어요.</p>}
      {(available || !!honey?.legacyBalance || exchange === null) && <Link href="/points/#honey-exchange" prefetch={false}>{available ? "할인 가능한 상담 보기" : "꿀방울 교환소 보기"} <ArrowRight size={16} aria-hidden="true" /></Link>}
    </div>
  </section>;
}

/** 이번 달 출석 달력. 출석한 날은 꿀방울 도장, 연속 보너스를 받은 날은 꿀단지 도장이다. */
function AttendanceCalendar({ honey, ymd }: { honey: JourneyHoney | null; ymd: string }) {
  const calendar = monthCalendar(honey?.day || ymd, honey?.monthDays);
  if (!calendar) return null;
  const stampedCount = calendar.cells.filter(cell => cell.stamped).length;
  return <div className={styles.calendar}>
    <div className={styles.calendarHead}>
      <h3>{calendar.month}월 출석 도장</h3>
      <small>{honey ? `이번 달 ${stampedCount}일 출석` : "출석하면 도장이 찍혀요"}</small>
    </div>
    <ol className={styles.weekdays} aria-hidden="true">{WEEKDAY_LABELS.map(label => <li key={label}>{label}</li>)}</ol>
    <ol className={styles.days} aria-label={`${calendar.year}년 ${calendar.month}월 출석 달력`}>
      {calendar.cells.map((cell, index) => <li key={cell.ymd} style={index === 0 && calendar.leading ? { gridColumnStart: calendar.leading + 1 } : undefined}
        data-stamped={cell.stamped || undefined} data-bonus={cell.bonus || undefined} data-today={cell.isToday || undefined} data-future={cell.isFuture || undefined}
        data-just-stamped={(cell.isToday && honey?.awarded) || undefined}
        aria-label={`${cell.day}일${cell.isToday ? " 오늘" : ""}${cell.bonus ? " 보너스 출석" : cell.stamped ? " 출석" : ""}`}>
        <span>{cell.day}</span>
        {cell.stamped && <i aria-hidden="true"><HoneyIcon size={cell.bonus ? 26 : 22} jar={cell.bonus} /></i>}
      </li>)}
    </ol>
  </div>;
}

/** 오늘 실천 퀘스트 두 개. 작은 실천은 로그인 시 기존 성장 규칙으로 경험치를 쌓고, 한 줄 기록은 이 기기에 저장된다. */
function TodayQuests({ journey }: { journey: DailyJourney }) {
  const { ymd, entry, quest, picked, savedAction, questDone, hasRecord, status } = journey;
  const [recordOpen, setRecordOpen] = useState(false);
  useEffect(() => {
    const openLinked = () => { if (window.location.hash === "#diary-today-record") setRecordOpen(true); };
    openLinked();
    window.addEventListener("hashchange", openLinked);
    return () => window.removeEventListener("hashchange", openLinked);
  }, []);
  return <div className={styles.quests}>
    <h3>오늘의 퀘스트</h3>
    <ol>
      <li className={styles.quest} data-done={questDone || undefined}>
        <span className={styles.check} aria-hidden="true" />
        <div>
          <small>작은 실천{status === "ready" ? " · 경험치" : ""}</small>
          <strong>{quest ? savedAction?.name || quest.text : picked?.action.name || "오늘의 행동을 고르고 있어요"}</strong>
          <p>{quest ? savedAction?.tip || "오늘 고른 작은 행동을 실천해 보세요." : picked?.action.tip || "잠시만 기다려 주세요."}</p>
          <div className={styles.questActions}>
            {quest
              ? <button type="button" className={questDone ? styles.ghostDark : styles.solid} aria-pressed={Boolean(quest.done)} onClick={journey.toggleQuest}>{quest.done ? "완료 · 되돌리기" : "실천 완료하기"}</button>
              : <>
                  <button type="button" className={styles.solid} disabled={!picked} onClick={journey.selectQuest}>이 퀘스트 받기</button>
                  <button type="button" className={styles.ghostDark} disabled={!picked} onClick={journey.rerollQuest}>다른 퀘스트</button>
                </>}
          </div>
        </div>
      </li>
      <li className={styles.quest} data-done={hasRecord || undefined}>
        <span className={styles.check} aria-hidden="true" />
        <div>
          <small>한 줄 기록</small>
          <strong>{hasRecord ? "오늘의 한 줄을 남겼어요" : "오늘 마음에 남은 장면 한 줄"}</strong>
          {!recordOpen && <div className={styles.questActions}>
            <button type="button" className={hasRecord ? styles.ghostDark : styles.solid} aria-expanded={false} onClick={() => setRecordOpen(true)}>{hasRecord ? "기록 다시 보기" : "한 줄 쓰기"}</button>
          </div>}
          {recordOpen && <div className={styles.paper}>
            <DiaryMoodPicker ymd={ymd} mood={entry?.moodEmoji || ""} label="오늘의 기분" />
            <DiaryRecordCard embedded />
            <p>기록은 이 기기의 브라우저에 저장돼요.</p>
            {journey.surface === "home" && <Link href="/diary/" onClick={() => trackEvent("daily_home_diary_opened", { surface: journey.surface })}>다이어리 더 보기 <span aria-hidden="true">→</span></Link>}
          </div>}
        </div>
      </li>
    </ol>
  </div>;
}

/** 출석 한 번·연속 보너스를 서버 규칙 그대로 한 문장으로. 규칙을 못 받았으면 숫자 없이 말한다. */
function attendLine(rules: HoneyRules | null) {
  if (!rules) return "출석 도장 한 번마다 꿀방울";
  return rules.attendanceEvery === 1 ? `출석 도장 한 번에 꿀방울 1개` : `출석 ${rules.attendanceEvery}번마다 꿀방울 1개`;
}

/** 비회원 가입 권유. 혜택 숫자는 공개 카탈로그의 지급 규칙(서버 상수)으로만 계산한다 — 가입 보상·현금 가치는 약속하지 않는다. */
function GuestInvite({ journey }: { journey: DailyJourney }) {
  const { rules, surface } = journey;
  // 연속 주기를 채운 날 하루치 = 평소 1방울 + 보너스. 출석 N번마다 1방울 규칙이면 하루치가 날마다 달라 말하지 않는다.
  const streakDay = rules && rules.attendanceEvery === 1 ? 1 + rules.streakBonus : null;
  const month = streakRunReward(30, rules);
  return <aside className={styles.invite} aria-labelledby="daily-invite-title">
    <p className={styles.eyebrow}>가입하면 생기는 것</p>
    <h3 id="daily-invite-title">들를 때마다 꿀방울이 쌓이는<br />나만의 출석부</h3>
    <ul className={styles.perks}>
      <li><HoneyIcon size={34} /><div><strong>{attendLine(rules)}</strong><small>하루 한 번, 이 달력에 내 도장이 남아요.</small></div></li>
      <li><HoneyIcon size={34} jar /><div><strong>{rules ? `${rules.streakEvery}일 이어 오면 보너스 ${rules.streakBonus}방울` : "닷새 이어 오면 보너스 꿀단지"}</strong>
        <small>{rules && streakDay ? `${rules.streakEvery}일째 되는 날은 그날만 꿀방울 ${streakDay}개.` : "연속 출석이 이어질수록 꿀단지가 채워져요."}</small></div></li>
      <li><span className={styles.perkMark} aria-hidden="true" /><div><strong>내 캐릭터 카드와 레벨</strong><small>메인과 마이에서 같은 친구를 만나요. 출석과 퀘스트로 경험치를 쌓아요.</small></div></li>
    </ul>
    {month !== null && <p className={styles.forecast}><span>30일을 빠짐없이 이으면</span><b>꿀방울 {month}개</b></p>}
    <a className={styles.joinButton} href={loginHref(surface)} onClick={() => trackEvent("daily_home_card_login", { surface, from: "invite" })}>
      <HoneyIcon size={28} />가입하고 첫 꿀방울 받기<ArrowRight size={18} aria-hidden="true" />
    </a>
    <small className={styles.joinNote}>이미 회원이라면 같은 버튼으로 로그인해 오늘 도장을 찍어요.</small>
  </aside>;
}

/** 꿀방울 사용처. 접어 두지 않고 상품 이름과 필요 방울 수를 공개 카탈로그 그대로 보여 준다. */
function HoneyUses({ journey }: { journey: DailyJourney }) {
  const { products, honey } = journey;
  if (!honey?.legacyBalance || !products.length) return null;
  return <section className={styles.uses} aria-labelledby="daily-uses-title">
    <div className={styles.usesHead}>
      <h3 id="daily-uses-title">기존 꿀방울 사용처</h3>
      <Link href="/fortune/prompt-hub/" prefetch={false}>운세 프롬프트 무료로 보기</Link>
    </div>
    {products.length > 0 && <ul>{products.map(item => <li key={item.productId}>
      <span>{item.group}</span><strong>{item.title}</strong><b><HoneyIcon size={18} />{item.honeyCost}</b>
    </li>)}</ul>}
    <p>기존 꿀방울 {honey.legacyBalance}방울만 직접 쓸 수 있어요. 새로 모은 꿀방울은 출석 이벤트 월정석으로 교환해 주세요.</p>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
    <a href="/ggulggul/?action=cdOpenAllFortunes">꿀꿀 운세 전체 보기 <ArrowRight size={15} aria-hidden="true" /></a>
  </section>;
}

/** 홈은 읽기 전용 진입점. 돌봄은 My의 같은 정원, 출석·기록은 다이어리에서 한다. */
function CompactGarden({ journey }: { journey: DailyJourney }) {
  const { status, profileStatus, profile, portrait, portraitFailed, progress, honey } = journey;
  const guest = status === "guest";
  const loading = status === "loading" || (status === "ready" && profileStatus === "loading");
  const failed = status === "error" || (status === "ready" && (profileStatus === "error" || portraitFailed));
  const pet = status === "ready" && profile && !loading && !failed ? portrait?.pet : null;
  const href = guest ? loginHref("home") : PET_MANAGE_HREF;
  const picture = <span className={styles.portrait}>
    {pet ? <span className={styles.profilePet} dangerouslySetInnerHTML={{ __html: petSpriteMarkup(pet) }} /> :
      loading || failed ? <span className={styles.portraitStatus} role="status">{loading ? "확인 중" : "다시 확인"}</span> :
      <span className={styles.profileEgg} role="img" aria-label="아직 부화하지 않은 달빛 알" />}
    {status === "ready" && profile && !loading && !failed && progress && <b className={styles.level}>Lv.{progress.currentLevel}</b>}
  </span>;
  const content = <>{picture}<span className={styles.gardenCopy}>
    <strong>{pet ? `나의 친구 · ${pet.name}` : "오늘의 기록이 캐릭터의 성장으로"}</strong>
    <span>{loading ? "나의 정원을 확인하고 있어요." : failed ? "정원을 불러오지 못했어요. 다시 확인해 주세요." : guest ? "로그인하고 나만의 친구를 만나요." : !profile ? "첫 카드를 만들고 나만의 친구를 만나요." : pet ? "메인과 마이에서 같은 친구를 돌봐요." : "나의 정원에서 달빛 알을 부화해요."}</span>
    {pet && <small className={styles.petState} data-pet-affection={pet.affection} data-pet-fed={pet.fed} data-pet-played={pet.played}>친밀도 {pet.affection} · {pet.fed ? "먹이 완료" : "먹이 기다리는 중"} · {pet.played ? "놀이 완료" : "놀이 기다리는 중"}</small>}
    {!loading && !failed && <b>{guest ? "로그인 · 가입하고 시작하기" : "나의 정원 열기"}<ArrowRight size={16} aria-hidden="true" /></b>}
  </span></>;
  return <div className={styles.compactGarden} data-daily-profile={status === "ready" && !loading && !failed ? profile?.profileId || profile?.id : undefined}>
    {loading || failed ? <div className={styles.gardenEntry}>{content}</div> :
      <a className={styles.gardenEntry} href={href} onClick={() => guest && trackEvent("daily_home_card_login", { surface: "home", from: "garden" })}>{content}</a>}
    {failed && <button type="button" className={styles.ghost} onClick={journey.retry}>정원 다시 불러오기</button>}
    {status === "ready" && honey && <p className={styles.gardenBalance} data-daily-balance><HoneyIcon size={20} />내 꿀단지 {honey.balance}방울 · {honey.attended ? "오늘 출석 완료" : "오늘 출석을 기다려요"}</p>}
    <Link className={styles.gardenActivity} href="/diary/#daily-home-title" prefetch={false}>운세 다이어리 · 오운완 퀘스트 <ArrowRight size={16} aria-hidden="true" /></Link>
    <ExchangeLinks balance={status === "ready" ? honey?.eventBalance ?? honey?.balance : undefined} />
    <p className={styles.gardenNote}>{attendLine(journey.rules)} · 퀘스트는 경험치.<br />할인 가능한 상담이 있을 때 출석 이벤트 월정석으로 교환할 수 있어요.</p>
  </div>;
}

/**
 * 내 캐릭터 출석부: 프로필 카드·꿀단지·출석 달력·오늘의 퀘스트를 한 장에 둔다(팝업 없음).
 * 🔴 출석·꿀방울·경험치 규칙은 서버(`/api/honey/attendance`, `/api/rpg/*`)에만 있다.
 */
export default function DailyCard({ surface }: { surface: JourneySurface }) {
  const [enabled, setEnabled] = useState(surface === "diary");
  const journey = useDailyJourney({ surface, enabled });
  const sectionRef = useRef<HTMLElement>(null);
  const saveFailed = useDiarySaveFailed();

  useEffect(() => {
    if (enabled) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") { setEnabled(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setEnabled(true); observer.disconnect(); }
    }, { rootMargin: "200px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);

  // 로그인 복귀(`/login/?next=/#daily-home-title`)는 이 카드로 바로 내려온다.
  useEffect(() => {
    const fromLogin = () => {
      if (window.location.hash !== LOGIN_RETURN_HASH) return;
      trackEvent("daily_home_login_return", { surface });
      setEnabled(true);
      sectionRef.current?.scrollIntoView({ block: "start" });
    };
    fromLogin();
    window.addEventListener("hashchange", fromLogin);
    return () => window.removeEventListener("hashchange", fromLogin);
  }, [surface]);

  const { honey, status, busy, message, stepsDone, hydrated, ymd } = journey;
  const cheer = cheerLine(ymd, stepsDone >= 3 ? "done" : journey.attended ? "stamped" : "ready");
  // 달빛 예화(연이 Dark) 카드 표면: 위 초승달·꽃가지 띠와 아래 맺음 가지는 기능 소개 카드의 생성 마스크를 그대로 쓴다.
  return <section id={surface === "home" ? "homeDailyCard" : undefined} ref={sectionRef} className={`${styles.card} ${surface === "home" ? styles.compact : ""} ${masks.masks}`} aria-labelledby="daily-home-title" data-daily-card={surface}>
    <span className={yehwa.crest} aria-hidden="true"><span className={yehwa.halo}><span className={yehwa.moon} /></span></span>
    <header className={styles.head}>
      <div>
        <p className={styles.eyebrow}>{surface === "home" ? "꽃과 달 사이 · 나의 친구" : "매일 한 번 · 꿀방울 도장"}</p>
        <h2 id="daily-home-title">{surface === "home" ? "나만의 작은 정원" : DAILY_CARD_TITLE}</h2>
      </div>
      {surface === "diary" && <span className={styles.today} aria-label={`오늘 도장 ${hydrated ? stepsDone : 0}개 중 3개`}>오늘 도장 <b>{hydrated ? stepsDone : 0}</b>/3</span>}
    </header>
    {surface === "home" ? <CompactGarden journey={journey} /> : <>
    <div className={styles.attend}>
      <p className={styles.cheer}><b>영냥이</b>{cheer}</p>
      {status === "ready" && honey
        ? !honey.attended && <button type="button" className={styles.stampButton} disabled={busy} onClick={journey.attend}>
            <HoneyIcon size={28} />{busy ? "도장 찍는 중" : "출석 도장 찍기"}
          </button>
        : status === "guest"
          ? <GuestInvite journey={journey} />
          : status === "error"
            ? <button type="button" className={styles.stampButton} onClick={journey.retry}>다시 확인하기</button>
            : <p className={styles.note} role="status">출석 정보 확인 중</p>}
      {message && <p className={styles.notice} role="status">{message}{honey?.awarded && honey.bonus ? ` ${honey.streakEvery}일 연속 보너스 ${honey.bonus}방울이 포함됐어요.` : ""}</p>}
      {saveFailed && <p className={styles.notice} role="status">{DIARY_SAVE_FAILED_TEXT}</p>}
    </div>
    <HoneyStatus journey={journey} />
    <AttendanceCalendar honey={honey} ymd={ymd} />
    <ProfileHeader journey={journey} />
    <TodayQuests journey={journey} />
    <HoneyUses journey={journey} />
    </>}
    <span className={yehwa.sprig} aria-hidden="true" />
  </section>;
}
