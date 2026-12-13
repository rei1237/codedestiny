"use client";

import dynamic from "next/dynamic";

const TarotGuideContent = dynamic(() => import("./TarotGuideContent"));

export default function TarotGuideRouteClient({ integrityNote = null, story = null, moonTale = null }) {
  return <TarotGuideContent moonTale={moonTale} story={story} integrityNote={integrityNote} />;
}
