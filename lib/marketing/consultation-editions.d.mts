export type Edition = {
  art: string;
  tone: 'ink' | 'wine' | 'night' | 'rose';
  title: string; intro: string; cta: string; concern: string; reason: string;
  voice: string; question: string; answer: string;
  chapters: Record<string,[string,string]>;
};
export const editions: Record<string, Edition>;
