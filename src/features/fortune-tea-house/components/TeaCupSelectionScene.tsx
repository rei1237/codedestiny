"use client";
import Image from "next/image";
import { fortuneTeaHouseAssets } from "../data/assets";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { teaHouseCups, type TeaHouseCup } from "../data/teaCups";
import TeaCupVisual from "./TeaCupVisual";
import TeaHouseStepGuide from "./TeaHouseStepGuide";
import styles from "../styles/tea-novel.module.css";
import { useTeaHouseCopy } from "../lib/teaHouseCopy";
type Props = { selectedCupId?: string; onSelect: (cup: TeaHouseCup) => void };
const CUP_SKIP_KEYS = ["id", "particleTone", "accent"];
const KO = {
 title: "오늘은 어떤 차를 내어드릴까요?",
 description: "당신의 고민에 가까운 잔을 골라 주세요. 차를 고르면 연이가 그 이야기를 함께 펼쳐요.",
 yeoniAlt: "달빛 아래에서 차를 권하는 인간형 연이", menuAria: "오늘의 차와 상담 주제",
 preview: "마음이 머무는 잔을 누르면, 어떤 이야기를 나눌 수 있는지 알려드려요.",
 confirmNamed: "{name}로 이어가기", pickFirst: "찻잔을 먼저 골라 주세요",
};
export default function TeaCupSelectionScene({ selectedCupId, onSelect }: Props) {
 const copy = useTeaHouseCopy("teaMenuNovel", KO);
 const cups = useTeaHouseCopy("teaCups", teaHouseCups, { skipKeys: CUP_SKIP_KEYS });
 const [previewId, setPreviewId] = useState(selectedCupId || "");
 const selected = cups.find(cup => cup.id === previewId);
 return <section className={styles.world + " " + styles.menu} aria-labelledby="teaCupSelectTitle">
  <TeaHouseStepGuide current={1} />
  <div className={styles.menuIntro}>
   <Image className={styles.menuPortrait} src={fortuneTeaHouseAssets.yeoni.transparent.cupPose} alt="연이" width={1086} height={1448} sizes="(max-width:700px) 120px,220px" />
   <div><h2 id="teaCupSelectTitle">{copy.title}</h2><p>{copy.description}</p></div>
  </div>
  <div className={styles.cups} role="group" aria-label={copy.menuAria}>
   {cups.map(cup => <button type="button" className={styles.cup} data-cup-id={cup.id} data-selected={cup.id === previewId} aria-pressed={cup.id === previewId} key={cup.id} onClick={event => { setPreviewId(cup.id); const card = event.currentTarget; requestAnimationFrame(() => card.scrollIntoView?.({ block: "nearest" })); }}>
    <TeaCupVisual cup={cup} state="normal" size="menu" className={styles.cupVisual} decorative />
    <span className={styles.cupTopic}>{cup.topic}</span><strong>{cup.name}</strong><small>{cup.description}</small>
   </button>)}
  </div>
  <div className={styles.cupPreview} data-ready={Boolean(selected)}>
   <p role="status">{selected ? <><strong>{selected.name}</strong>{selected.selectionComment}</> : copy.preview}</p>
   <button type="button" className={styles.primary} disabled={!selected} onClick={() => { const cup = teaHouseCups.find(item => item.id === previewId); if (cup) onSelect(cup); }}>{selected ? copy.confirmNamed.replace("{name}", selected.name) : copy.pickFirst}<ArrowRight size={18} aria-hidden /></button>
  </div>
 </section>;
}
