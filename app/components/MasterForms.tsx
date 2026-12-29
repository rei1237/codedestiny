"use client";

import { useRef, useState } from "react";
import { ArrowRight, RefreshCw, X } from "lucide-react";
import { POPULAR_SERVICES, serviceArtwork } from "@/js/core/popular-services.mjs";
import styles from "./master-forms.module.css";

const profiles = [
  { id:"yeoni", profile:"yeoni-teahouse", name:"연이", spirit:"꽃돼지", line:"연꽃을 단 꽃돼지 연이예요. 마음을 전하기 어려운 날, 말문을 여는 첫마디를 함께 찾아요.", services:["fortune-tea-house","love-secret-ai","tarot-mindscan"] },
  { id:"neo", profile:"neo-strategy", name:"네오", spirit:"영냥이", line:"달 모자를 쓴 영냥이의 이름은 네오. 두 선택 사이에서 망설일 때, 지금 확인할 것부터 짚어 드려요.", services:["neo-operation-room","neo-consultation","new-year-ai"] },
  { id:"musung", profile:"musung-ziwei", name:"무성", spirit:"까마귀", line:"검은 깃을 두른 까마귀 무성. 자미두수로 별이 자리한 곳과 그 힘을 살펴, 내 기질이 빛나는 환경을 읽어요.", services:["fusion-fortune","naming-ai"] },
  { id:"yun", profile:"yun-astrology", name:"윤달", spirit:"흑두루미", line:"흑두루미로 밤하늘을 나는 윤달. 별의 움직임을 살피며 삶의 전환점을 짚어요.", services:["life-book-ai","nakshatra-ai"] },
  { id:"hanbi", profile:"hanbi-sukuyo", name:"서한비", spirit:"검은 호랑이", line:"붉은 눈의 검은 호랑이 서한비. 두 사람이 가까워지는 순간과 자꾸 엇갈리는 이유를 살펴요.", services:["karma-destiny-ai","master-love-codex","love-secret-ai"] },
];
const base = "/images/home/atelier-v2/";
type Profile = typeof profiles[number];

function Pair({ item, reverse = false, large = false }: { item: Profile; reverse?: boolean; large?: boolean }) {
  const human = large ? "/images/master-profiles/"+item.profile+"-portrait.webp" : base+item.id+"-profile.webp";
  const spirit = large ? item.id === "yeoni" ? "/images/explore/yeoni-mascot.webp" : item.id === "neo" ? "/assets/yeongnyangi/original/hero-480.webp" : base+item.id+"-animal.webp" : base+item.id+"-mascot.webp";
  return <span className={large ? styles.pair : styles.faces} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={reverse ? spirit : human} className={reverse ? styles.animal : undefined} alt="" decoding="async" />
    {large && <RefreshCw size={20} />}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={reverse ? human : spirit} className={reverse ? undefined : styles.animal} alt="" decoding="async" />
  </span>;
}

export default function MasterForms() {
  const [animals, setAnimals] = useState(false);
  const [selected, select] = useState<Profile | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  return <section id="masters" className={styles.masters} aria-labelledby="masterIntroTitle">
    <div className={styles.heading}>
      <h2 id="masterIntroTitle">다섯 마스터의 두 모습</h2>
      <button type="button" aria-pressed={animals} onClick={() => setAnimals(s => !s)}>
        <RefreshCw size={16} aria-hidden="true" />{animals ? "사람 모습" : "동물 모습"}
      </button>
    </div>
    <div className={styles.cast}>
      {profiles.map(item => <button key={item.id} type="button" aria-haspopup="dialog" onClick={() => { select(item); dialog.current?.showModal(); }}>
        <Pair item={item} reverse={animals} />
        <span><b>{item.name}</b><small>{item.spirit}</small></span>
      </button>)}
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="formName" onClose={() => select(null)}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div>
        <button className={styles.close} type="button" aria-label="닫기" onClick={() => dialog.current?.close()}><X size={20}/></button>
        {selected && <>
          <h2 id="formName">{selected.spirit} {selected.name}</h2>
          <Pair item={selected} large />
          <p>{selected.line}</p>
          {selected.services.map(id => {
            const service = POPULAR_SERVICES.find(item => item.id === id);
            const art = serviceArtwork(id);
            if (!service || !art) return null;
            return <a key={id} className={styles.service} href={service.href}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...art} sizes="96px" width={96} height={64} decoding="async" alt="" />
              <span>{service.name}<small>{service.price.toLocaleString("ko-KR")}원{service.priceFrom && "부터"}</small></span>
              <ArrowRight size={18} aria-hidden="true" />
            </a>;
          })}
        </>}
      </div>
    </dialog>
  </section>;
}
