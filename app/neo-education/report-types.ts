export type NeoBlock = { basis: string; content: string; references: string[] };
export type NeoCandidate = { id: string; fieldId: string; title: string; selectionBasis: string; reason: string; subjects: string[]; majors: string[]; work: string; practice: string; ageActivity: string; alternative: string; sourceIds: string[]; observationReferences: string[] };
export type NeoReport = {
  schemaVersion: number; title: string; aiGenerated: boolean; isExample?: boolean;
  masterIntroduction: NeoBlock[]; birthChartSummary: NeoBlock[]; traditionalInterpretations: NeoBlock[];
  learningApproaches: NeoBlock[]; interestExploration: NeoBlock[]; parentingGuide: NeoBlock[]; growthRoadmap: NeoBlock[]; letterFromNeo: NeoBlock[];
  // Added in schema v3; absent from saved v2 reports.
  ziweiCareerAptitude?: NeoBlock[]; fitAndMismatch?: NeoBlock[]; luckFlow?: NeoBlock[];
  careerCandidates: NeoCandidate[]; majorReferences: { candidateId: string; majors: string[]; sourceIds: string[]; note: string }[];
  annualFortuneThemes: { year: number; theme: string; basis: string; references: string[]; action: string; caution: string }[];
  limitations: string[]; sourceReferences: { id: string; title: string; url: string; publisher: string; reviewedAt: string }[];
};
