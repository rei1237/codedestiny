export type TutorialId = 'service-tour' | 'consultation-flow' | 'result-reading' | 'pass-payment';
export type TutorialGuideId = 'yeoni' | 'yeongnyangi' | 'neo' | 'yun';
export type TutorialVoice = 'polite' | 'plain' | 'cat';

export type TutorialArt = Readonly<{
  src: string;
  width: number;
  height: number;
  /** 여러 칸이 한 장에 든 그림에서 쓸 가로 구간(px). */
  crop?: Readonly<{ x: number; width: number }>;
}>;

export type TutorialGuide = Readonly<{ nameKey: string; voice: TutorialVoice; portrait: TutorialArt }>;
export type TutorialCta = Readonly<{ href: string; labelKey: string }>;

export type TutorialDefinition = Readonly<{
  id: TutorialId;
  copy: string;
  guides: readonly TutorialGuideId[];
  voices: readonly TutorialVoice[];
  cutRange: readonly [number, number];
  cuts: readonly Readonly<{ id: string; text: string; art: Readonly<Partial<Record<TutorialGuideId, TutorialArt>>>; noDepthText?: string }>[];
  cta: TutorialCta;
  hereLabelKey?: string;
}>;

export type ResolvedTutorial = {
  id: TutorialId;
  guide: TutorialGuideId;
  guideNameKey: string;
  portrait: TutorialArt;
  bannerKey: string;
  titleKey: string;
  cuts: { id: string; textKey: string; art: TutorialArt | null }[];
  cta: TutorialCta;
  hereLabelKey: string;
};

export const TUTORIAL_NAMESPACE: 'tutorial';
export const TUTORIAL_GUIDES: Readonly<Record<TutorialGuideId, TutorialGuide>>;
export const TUTORIAL_WEBTOONS: Readonly<Record<TutorialId, TutorialDefinition>>;
export const TUTORIAL_IDS: readonly TutorialId[];

export function tutorialSeenKey(id: string): string;
export function tutorialGuideFor(item?: { narrator?: string | null; host?: string | null } | null): TutorialGuideId;
export function resolveTutorial(id: string, guideId?: string | null, options?: { noDepth?: boolean } | null): ResolvedTutorial | null;
