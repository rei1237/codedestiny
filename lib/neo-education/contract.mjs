export const NEO_EDUCATION_CONTRACT_VERSION = 'neo-education-v1';
export const NEO_EDUCATION_CHAPTERS = Object.freeze([
  'summary', 'temperament', 'learning', 'environment', 'subjects',
  'career-exploration', 'timing', 'exam-routine', 'parent-dialogue', 'roadmap',
]);
export const NEO_EDUCATION_SCOPE = '전통 명리학에 기반한 문화 콘텐츠와 일반적인 학습·진로 탐색 정보입니다. 아이의 지능·진단·성적·합격 가능성이나 가치를 평가하지 않습니다.';
const choices = {
  schoolStage: ['preschool', 'primary', 'middle', 'high', 'other', 'unknown'],
  explorationGoal: ['learning-environment', 'subject-exploration', 'career-exploration', 'undecided'],
  birthTimeCertainty: ['known', 'approximate', 'unknown'],
};
const id = { type: 'string', minLength: 1, maxLength: 80, pattern: '^[A-Za-z0-9_.:-]+$' };
export const NEO_EDUCATION_INPUT_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['profileId', 'guardianConsentReceiptId', ...Object.keys(choices)],
  properties: {
    profileId: id, guardianConsentReceiptId: id,
    ...Object.fromEntries(Object.entries(choices).map(([key, values]) => [key, { type: 'string', enum: values }])),
  },
};
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const text = value => typeof value === 'string' && value.trim().length > 0;
const validId = value => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,80}$/.test(value);

export function parseNeoEducationInput(value) {
  if (!exact(value, NEO_EDUCATION_INPUT_SCHEMA.required)
    || !validId(value.profileId) || !validId(value.guardianConsentReceiptId)
    || !Object.entries(choices).every(([key, values]) => values.includes(value[key]))) return null;
  // A receipt ID is a reference, NOT proof of guardianship or consent. Resolve it server-side.
  return { ...value };
}

const textSchema = { type: 'string', minLength: 1 };
const refsSchema = { type: 'array', minItems: 1, uniqueItems: true, items: textSchema };
const blockSchema = {
  type: 'object', additionalProperties: false, required: ['basis', 'content', 'references'],
  properties: { basis: { type: 'string', enum: ['traditional', 'learning-information'] }, content: textSchema, references: refsSchema },
};
export const NEO_EDUCATION_RESULT_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['schemaVersion', 'title', 'chapters', 'limitations', 'closing'],
  properties: {
    schemaVersion: { type: 'integer', enum: [1] }, title: textSchema, closing: textSchema,
    limitations: { type: 'array', minItems: 1, items: textSchema },
    chapters: { type: 'array', minItems: 10, maxItems: 10, items: {
      type: 'object', additionalProperties: false, required: ['id', 'title', 'blocks'],
      properties: { id: { type: 'string', enum: NEO_EDUCATION_CHAPTERS }, title: textSchema,
        blocks: { type: 'array', minItems: 1, items: blockSchema } },
    } },
  },
};

// Structural/evidence validation only. This does not certify the meaning of generated prose.
// IDs come from the stored server snapshot and an independently reviewed learning-source catalog.
export function parseNeoEducationResult(value, { factIds = [], learningSourceIds = [] } = {}) {
  if (!exact(value, NEO_EDUCATION_RESULT_SCHEMA.required) || value.schemaVersion !== 1
    || !text(value.title) || !text(value.closing) || !Array.isArray(value.limitations)
    || !value.limitations.length || !value.limitations.every(text)
    || !Array.isArray(value.chapters) || value.chapters.length !== NEO_EDUCATION_CHAPTERS.length) return null;
  const facts = new Set(factIds), sources = new Set(learningSourceIds);
  for (const [index, chapter] of value.chapters.entries()) {
    if (!exact(chapter, ['id', 'title', 'blocks']) || chapter.id !== NEO_EDUCATION_CHAPTERS[index]
      || !text(chapter.title) || !Array.isArray(chapter.blocks) || !chapter.blocks.length) return null;
    for (const block of chapter.blocks) {
      if (!exact(block, ['basis', 'content', 'references']) || !text(block.content)
        || !['traditional', 'learning-information'].includes(block.basis)
        || !Array.isArray(block.references) || !block.references.length
        || new Set(block.references).size !== block.references.length
        || !block.references.every(ref => text(ref) && (block.basis === 'traditional' ? facts : sources).has(ref))) return null;
    }
  }
  return JSON.parse(JSON.stringify(value));
}
