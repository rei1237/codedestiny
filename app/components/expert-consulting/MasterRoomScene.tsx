import EntryOrnament from "@/app/components/service-intro/EntryOrnament";
import ConsultationScene from "./ConsultationScene";
import { responsiveServiceArtwork } from "@/js/core/popular-services.mjs";

import styles from "./ConsultationScene.module.css";

export type RoomMaster = "neo" | "neo-decision" | "yun" | "musung" | "hanbi" | "human" | "codex" | "fusion" | "heukwol" | "karma" | "love";

export default function MasterRoomScene({ master, still = false, shot = "wait" }: { master: RoomMaster; still?: boolean; shot?: "intro" | "wait" | "complete" }) {
  if (master === "karma" && shot === "intro") {
    const artwork = responsiveServiceArtwork("/images/service-introductions/karma-destiny-ai-320.webp", [480, 960, 1536]);
    return <div className={styles.roomFrame} data-shot={shot}>
      <img {...artwork} sizes="(max-width: 780px) 94vw, 736px"
        width={1536} height={1024} style={{width:"100%",height:"auto",borderRadius:14}} alt="달빛 아래 서로를 바라보는 네오와 서한비의 옷깃 사이에 매듭진 붉은 실" fetchPriority="high" />
    </div>;
  }
  const base = `/images/consultation-rooms/${master}`;
  const cover = base + ".webp";
  // The earlier clips show different character designs. Keep the new portraits
  // consistent from the illustrated introduction through report generation.
  const illustrated = master === "heukwol" || master === "musung" || master === "love" || master === "fusion";
  return <div className={styles.roomFrame} data-shot={shot}>
    {shot === "intro" && master !== "fusion" && <EntryOrnament />}
    {still || illustrated ? <img src={cover} width={960} height={540} style={{width:"100%",height:"auto",borderRadius:16}} alt=""/>
     : <ConsultationScene priority={shot === "intro"} key={master} poster={cover} clip={base + ".mp4" + (shot === "complete" ? "#t=3,8" : shot === "intro" ? "#t=0,6" : "")} loop={shot === "wait"}/>}
    <img className={styles.roomPetals} src="/images/fortune-tea-house/renewal/prop-petals.webp" width={32} height={20} alt="" loading="lazy" />
  </div>;
}
