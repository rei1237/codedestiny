import type { FeatureEdition } from '../../js/feature-detail-panels.mjs';

export const featureEditions: Record<string, FeatureEdition | undefined>;
export const featureDetailFields: Record<string, {
  type: 'text'; base: string; page: string; label: string; serviceId: string; max: number;
}>;
