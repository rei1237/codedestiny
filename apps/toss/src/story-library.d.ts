declare module 'virtual:service-guide' {
  export const artRoot: string;
  export const episodeOrigin: string;
  export const featureKeys: Record<string,string>;
  export const destinations: Record<string,string>;
  export const quickGuideStories: typeof import('../../../lib/brand/service-guide-webtoon.mjs').quickGuideStories;
  export const guideGroups: typeof import('../../../lib/brand/service-guide-webtoon.mjs').guideGroups;
}
