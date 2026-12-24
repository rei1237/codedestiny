"use client";
import Image from "next/image";
import { ArrowRight, BookOpen } from "lucide-react";
import type { FortuneTeaHouseHoneyDropsState } from "../data/consult";
import { albumVisitCopy } from "../data/albumVisitCopy";
import { fortuneTeaHouseAssets } from "../data/assets";
import { honeyDropBalances, TAROT_ALBUM_UNLOCK_COST } from "../lib/honeyDrops";
import { useTeaHouseCopy } from "../lib/teaHouseCopy";
import styles from "../styles/tea-album.module.css";

const rewardLabels = { honeyLabel: "꿀방울", countValue: "{count}개" };

export default function TeaHouseAlbumInvitation({ honeyDrops, onOpen }: {
  honeyDrops: FortuneTeaHouseHoneyDropsState | null;
  onOpen: React.MouseEventHandler<HTMLButtonElement>;
}) {
  const copy = useTeaHouseCopy("albumVisit", albumVisitCopy);
  const reward = useTeaHouseCopy("honeyReward", rewardLabels);
  const { event, total } = honeyDropBalances(honeyDrops);
  const progress = event > 0
    ? `${reward.honeyLabel} ${reward.countValue.replace("{count}", String(total))}`
    : copy.progress.replace("{count}", String(total)).replace("{cost}", String(TAROT_ALBUM_UNLOCK_COST));
  return <section className={styles.invitation} aria-labelledby="teaAlbumInvitationTitle">
    <Image src={fortuneTeaHouseAssets.premium.tarotAlbumCover} alt="" width={120} height={170} className={styles.bookCover}/>
    <div><span className={styles.eyebrow}>{copy.eyebrow}</span><h2 id="teaAlbumInvitationTitle">{copy.title}</h2><p>{copy.description.replace("{cost}", String(TAROT_ALBUM_UNLOCK_COST))}</p>
      <span className={styles.balance}>{honeyDrops?.tarotAlbumUnlocked ? copy.unlocked : honeyDrops?.authenticated ? progress : honeyDrops ? copy.guest : copy.loading}</span>
      </div>
    <button className={styles.primary} type="button" onClick={onOpen}><BookOpen size={18} aria-hidden/>{copy.open}<ArrowRight size={16} aria-hidden/></button>
  </section>;
}
