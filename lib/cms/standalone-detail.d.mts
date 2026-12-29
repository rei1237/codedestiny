export type StandaloneDetail = {
  name: string; image: string; focus: string; lead: string; example?: string;
  prefix: string; cta: string;
};
export const standaloneDetails: Record<string, StandaloneDetail | undefined>;
export const standaloneDetailFields: Record<string, {
  type: 'text'; base: string; page: string; label: string; serviceId: string; max: number;
}>;
