import { consultationStories as stories, storyBenefits as benefits, consultationDetails as details, detailThemes as themes } from '@/lib/brand/consultation-stories.mjs';
import type { HookBubble } from './[slug]/HookCarousel';
export const consultationStories: Record<string,{lead:string;basis:string;invitation:string;voices:string}> = stories;
export const storyBenefits: Record<string,string[]> = benefits;
export type ConsultationDetail = {
  theme?: string; headline?: string; ctaLabel?: string;
  hook?: { src: string; alt: string; bubbles?: HookBubble[] }[];
  benefitNotes?: string[];
  preview?: { sample: string; shown: number; blurred: number[] };
  readers?: string[]; readerPortraits?: Record<string, { src: string; srcSet?: string }>; reviewProductId?: string;
  faq?: { q: string; a: string; link?: { href: string; label: string } }[];
};
export const consultationDetails = details as unknown as Record<string, ConsultationDetail>;
export const detailThemes: Record<string, Record<string, string>> = themes;
export const signatureStoryIds = ['love-secret', 'new-year', 'life-book', 'neo', 'tea', 'codex'] as const;
export const expertStoryIds = ['ziwei', 'astrology', 'vedic', 'sukuyo-compat', 'legacy-naming', 'karma', 'fusion'] as const;
