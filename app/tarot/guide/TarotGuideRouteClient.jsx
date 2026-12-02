"use client";

import dynamic from "next/dynamic";

const TarotGuideContent = dynamic(() => import("./TarotGuideContent"));

export default function TarotGuideRouteClient({ integrityNote = null, story = null }) {
  return <TarotGuideContent story={story} integrityNote={integrityNote} />;
}
