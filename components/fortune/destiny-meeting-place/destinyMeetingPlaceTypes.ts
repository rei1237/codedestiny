export type DestinyElement = "wood" | "fire" | "earth" | "metal" | "water";

export type DestinyPlaceType =
  | "city"
  | "nature"
  | "cafe"
  | "culture"
  | "travel"
  | "spiritual"
  | "water"
  | "mountain"
  | "night"
  | "daily";

export type DestinyMeetingPlaceResult = {
  summary: {
    title: string;
    oneLine: string;
    mainEnergy: string;
    romanceKeyword: string;
    placeTheme: string;
  };
  energyProfile: {
    dayMaster: string;
    usefulElements: DestinyElement[];
    avoidElements: DestinyElement[];
    strongestElement?: DestinyElement;
    weakestElement?: DestinyElement;
    relationshipPattern: string;
    meetingStyle: string;
    /** 맨 앞 usefulElements 가 먼저 필요한 까닭 */
    needReason?: string;
  };
  recommendedPlaces: Array<{
    rank: number;
    name: string;
    type: DestinyPlaceType;
    element: DestinyElement;
    sceneDescription?: string;
    emotionalHook?: string;
    conversationOpener?: string;
    reason: string;
    actionTip: string;
    /** 50점에서 시작해 사주의 사실 하나하나가 더하고 뺀 점수. 내역은 scoreNote */
    romancePotential: number;
    scoreNote?: string;
  }>;
  recommendedCountries: Array<{
    rank: number;
    country: string;
    cities: string[];
    element: DestinyElement;
    reason: string;
    bestFor: string;
    travelMood: string;
  }>;
  meetingPlaceTypes: Array<{
    title: string;
    description: string;
    whyItFits: string;
    examplePlaces: string[];
    caution: string;
  }>;
  luckyTiming: {
    bestSeasons: string[];
    bestMonths: string[];
    bestDays?: string[];
    bestTimeOfDay: string[];
    explanation: string;
  };
  destinyItems: Array<{
    item: string;
    element: DestinyElement;
    usage: string;
    reason: string;
  }>;
  stylingGuide: {
    colors: string[];
    mood: string;
    outfit: string;
    fragrance?: string;
    accessory?: string;
  };
  avoidGuide: {
    avoidPlaces: string[];
    avoidTiming: string[];
    avoidPatterns: string[];
    reason: string;
  };
  practicalPlan: {
    todayAction: string;
    thisWeekAction: string;
    thisMonthAction: string;
    travelAction: string;
    toneReminder?: string;
    microActions?: string[];
  };
  promptPack?: {
    title: string;
    intro: string;
    prompts: Array<{
      id: string;
      title: string;
      category: string;
      intent: string;
      relatedPlace?: string;
      prompt: string;
    }>;
  };
};

export type MeetingEnergyProfile = {
  dayMasterLabel: string;
  dayMasterStem: string;
  usefulElements: DestinyElement[];
  avoidElements: DestinyElement[];
  strongestElement?: DestinyElement;
  weakestElement?: DestinyElement;
  primaryElement: DestinyElement;
  secondaryElement: DestinyElement;
  needReason: string;
  /** 시를 몰라 용신이 반반으로 갈린 명식. usefulElements 에는 배우자 자리의 오행을 넣는다 */
  balanced: boolean;
  /** 배우자 자리(일지) */
  spouseBranch: { label: string; name: string; element: DestinyElement; direction?: string };
  relationshipPattern: string;
  meetingStyle: string;
  dominantTenStarGroup: "expression" | "wealth" | "officer" | "resource" | "peer";
  sinsalSignals: {
    dohwa: boolean;
    hongyeom: boolean;
    hwagae: boolean;
    yeokma: boolean;
  };
};
