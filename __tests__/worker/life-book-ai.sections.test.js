/**
 * 인생의 책 · 인생 총운 — 섹션 병렬 생성의 계약 테스트.
 *
 * 이 파일이 지키는 것은 하나다: **섹션이 각자의 목표 분량만 채우면, 조립본이 품질 게이트를 통과한다.**
 * 이게 깨지면 섹션을 아무리 잘 생성해도 세션이 영원히 완료되지 않는다(2026-08-01 이전의 장애 형태).
 * 순수 함수만 검증하므로 모킹이 필요 없다.
 */
import { __lifeBookAiTestUtils, nativeLifeBookContract, isStuckDeliveryComplete } from "../../worker/routes/life-book-ai.js";
import { calculateLifeBookAiSaju } from "../../worker/lib/life-book-ai-saju.js";
import { tokensRequiredForChars } from "../../worker/lib/llm-budget.js";
import { createHash } from "node:crypto";
import { SAJU_LUCK_JUDGEMENT_RULE } from "../../worker/lib/saju-temperament.js";

const {
  lifeBookLengthOptions,
  buildSectionPlan,
  buildSectionPrompt,
  pickSajuSlice,
  assembleReport,
  mapIssuesToSections,
  reportTotalContentChars,
  getLifeBookReportQualityIssues,
  scrubBirthValues,
  scrubSectionBody,
  generationWaveCap,
  buildPriorHalfExcerpt,
  normalizeEvidenceRefs,
  isLifeBookComplete,
  isLifeBookSoftIssue,
  publicSession,
  scrubLifeBookSectionResult,
  lifeBookLengthBoostTarget,
  lifeBookSectionValid,
  dropPriorHalfRepeats,
  repairLifeBookSectionResult,
  salvageLifeBookSectionJson,
} = __lifeBookAiTestUtils;

test('a missing middle chapter cannot shift the identity or short-draft allowance of later chapters', () => {
  const plan = buildSectionPlan(lifeBookInput);
  const sections = buildSectionsAtTarget(plan);
  sections['chapter-2'] = { id: 'chapter-2', ok: false, attempts: 2, body: null };
  sections['chapter-3'].body.content = '계산 근거를 따라 현실에서 실천할 방향을 정리합니다.';
  const report = assembleReport(lifeBookInput, plan, sections);
  const issues = getLifeBookReportQualityIssues(JSON.stringify(report), lifeBookInput, lifeBookLengthOptions(plan, sections));
  expect(report.chapters.map(row => row.chapterNumber)).toEqual([1, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(issues).toContain('chapter_count_mismatch');
  expect(issues).toContain('chapter_2_content_missing');
  expect(issues).not.toContain('chapter_2_content_too_short');
  expect(issues).not.toContain('chapter_3_content_too_short');
  expect(mapIssuesToSections(issues, plan, sections).targets).toContain('chapter-2');
});

const birthInfo = {
  name: "테스트",
  gender: "male",
  birthDate: "1990-05-15",
  birthTime: "08:30",
  birthTimeUnknown: false,
  calendarType: "solar",
};
const lifeFortuneInput = { consultationType: "lifeFortune", topic: "전체 인생 총운", birthInfo };
const lifeBookInput = { consultationType: "lifeBook", topic: "전체 인생 흐름", birthInfo };

test('question fit is pinned only for new sessions without changing the legacy prompt or plan', () => {
  const plan = buildSectionPlan(lifeBookInput);
  const before = JSON.stringify(plan);
  const legacy = buildSectionPrompt(lifeBookInput, {}, plan[0]);
  const unpinned = buildSectionPrompt(lifeBookInput, {}, plan[0], '', { questionFitQuestion: '이직해도 될까요?' });
  const pinned = buildSectionPrompt(lifeBookInput, {}, plan[0], '', { questionFit: true, questionFitQuestion: '이직해도 될까요?' });
  expect(unpinned).toBe(legacy);
  expect(pinned.startsWith(legacy)).toBe(true);
  expect(pinned).toContain('question-fit-v1');
  expect(pinned).toContain('"primary":"job_change"');
  expect(JSON.stringify(plan)).toBe(before);
});

/** 목표 분량을 채운 본문. 같은 문장이 장을 넘나들면 duplicate_narrative 에 걸리므로 장마다 다르게 만든다. */
function filler(seed, length) {
  const unit = `${seed} 일간과 월지, 오행과 조후, 십성의 작동을 함께 살피며 삶에서 드러나는 선택의 리듬을 차분히 짚습니다. `
    + `${seed} 대운과 세운이 열어 주는 때를 근거로 삼고, 관계와 일과 재물의 흐름을 조정할 방향을 남깁니다. `;
  const compact = unit.replace(/\s/g, "");
  return compact.repeat(Math.ceil(length / compact.length) + 1).slice(0, length);
}

/** 각 섹션이 targetChars 를 채웠을 때의 sections 맵. */
function buildSectionsAtTarget(plan, { scale = 1 } = {}) {
  const sections = {};
  for (const section of plan) {
    if (section.kind === "frame") {
      sections[section.id] = {
        id: section.id,
        kind: "frame",
        ok: true,
        attempts: 1,
        chars: 40,
        body: {
          title: section.title,
          subtitle: "타고난 명식과 시간의 흐름으로 읽는 삶의 큰 방향",
          profileSummary: {},
          coreSummary: { oneLine: "삶의 큰 줄기가 조용히 드러납니다.", lifeTheme: "균형과 전환", strongestElement: "계산 기반", neededBalance: "생활 리듬" },
          finalMessage: "당신의 다음 장은 조용하지만 분명하게 열립니다.",
        },
      };
      continue;
    }
    const content = filler(`${section.id}`, Math.round(section.targetChars * scale));
    const body = section.kind === "expert"
      ? {
        title: section.title,
        content,
        guidance: ["강한 기운은 쓰임을 분명히 하세요.", "부족한 기운은 생활의 순서로 보완하세요."],
        evidenceRefs: [...section.evidenceRefs],
      }
      : {
        chapterNumber: section.index + 1,
        title: section.title,
        summary: `${section.index + 1}장의 핵심 흐름이 한 문장으로 머무릅니다.`,
        content,
        advice: ["오늘 붙잡을 선택을 작게 정리하세요.", "관계와 생활의 리듬을 서두르지 마세요.", "우선순위를 다시 세우세요."],
        evidenceRefs: [...section.evidenceRefs],
      };
    sections[section.id] = { id: section.id, kind: section.kind, ok: true, attempts: 1, chars: content.length, body };
  }
  return sections;
}

describe("섹션 계획", () => {
  test("두 상품 모두 15섹션(장 10 + 깊은 판독 4 + 프레임 1)이다", () => {
    for (const input of [lifeFortuneInput, lifeBookInput]) {
      const plan = buildSectionPlan(input);
      expect(plan).toHaveLength(15);
      expect(plan.filter((s) => s.kind === "chapter")).toHaveLength(10);
      expect(plan.filter((s) => s.kind === "expert")).toHaveLength(4);
      expect(plan.filter((s) => s.kind === "frame")).toHaveLength(1);
    }
  });

  test("한 웨이브(동시성 4)가 엣지 예산 안에 들어오도록 섹션 토큰 상한이 잡혀 있다", () => {
    // gemini-2.5-flash 비스트리밍 ≈200 tok/s. 섹션 상한이 45초(=9,000토큰)를 넘으면
    // 섹션 타임아웃이 상시 발생해 웨이브가 영원히 끝나지 않는다.
    for (const section of buildSectionPlan(lifeFortuneInput)) {
      expect(section.maxOutputTokens).toBeLessThanOrEqual(10000);
    }
  });

  test("총운 섹션 목표 합계가 요구 분량(30,000~60,000자) 안에 있다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const total = plan.reduce((sum, s) => sum + s.targetChars, 0);
    expect(total).toBeGreaterThanOrEqual(30000);
    expect(total).toBeLessThanOrEqual(60000);
  });

  test("인생의 책 섹션 목표 합계가 요구 분량(20,000~46,000자) 안에 있다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const total = plan.reduce((sum, s) => sum + s.targetChars, 0);
    expect(total).toBeGreaterThanOrEqual(20000);
    expect(total).toBeLessThanOrEqual(46000);
  });

  test("인생의 책 섹션 토큰 상한도 10,000 이하다", () => {
    for (const section of buildSectionPlan(lifeBookInput)) {
      expect(section.maxOutputTokens).toBeLessThanOrEqual(10000);
    }
  });
});

describe("구성 V2", () => {
  test("V1 계획은 옛 세션이 쓰던 객체 그대로다(관점·버전 필드 없음, 1장 목표 2,600자)", () => {
    const v1 = buildSectionPlan(lifeBookInput, { version: 1 });
    expect(v1.some((s) => "planVersion" in s || "perspective" in s || "questionOwner" in s)).toBe(false);
    expect(v1[0]).toMatchObject({ targetChars: 2600, maxOutputTokens: 7000 });
    expect(v1[0].guide).toBe("일간과 월지, 지장간, 오행 분포로 타고난 성정의 원형을 이야기처럼 풉니다.");
  });

  test("V1 섹션 프롬프트에는 V2 관점·질문 규칙 줄이 없다", () => {
    for (const input of [lifeBookInput, lifeFortuneInput]) {
      const prompt = buildSectionPrompt(input, {}, buildSectionPlan(input, { version: 1 })[0], "");
      expect(prompt).not.toContain("이 조각만 맡는 관점");
      expect(prompt).not.toContain("상담 주제는 이 장에서만");
    }
  });

  test("새 세션 기본은 V2: 장·판독마다 관점이 있고 1장만 질문을 맡는다", () => {
    for (const input of [lifeBookInput, lifeFortuneInput]) {
      const plan = buildSectionPlan(input);
      const parts = plan.filter((s) => s.kind !== "frame");
      expect(parts.every((s) => s.planVersion === 2 && s.perspective)).toBe(true);
      expect(parts.filter((s) => s.questionOwner).map((s) => s.id)).toEqual(["chapter-1"]);
    }
  });

  test("V2 1장 프롬프트: 근거의 쉬운 뜻 → 생활 장면 공감 2~3개 → 다음 장 연결, 질문은 한 번만 인용", () => {
    for (const input of [lifeBookInput, lifeFortuneInput]) {
      const plan = buildSectionPlan(input);
      const first = buildSectionPrompt(input, {}, plan[0], "");
      expect(first).toMatch(/쉬운 말로 풉니다[\s\S]*생활 장면 2~3개[\s\S]*다음 장들/);
      expect(first).toContain("상담 주제는 이 장에서만 딱 한 번 그대로 인용");
      const later = buildSectionPrompt(input, {}, plan[4], "");
      expect(later).toContain("상담 주제를 다시 인용하거나 되묻지 말고");
      expect(later).toContain(`이 조각만 맡는 관점: ${plan[4].perspective}`);
      expect(later).toContain("'결국 중요한 것은', '다시 말해', '앞서 말했듯'");
    }
  });

  test("V2 장 목표는 올리되 전달 하한(minChars)은 그대로다", () => {
    const lb = buildSectionPlan(lifeBookInput);
    const lbV1 = buildSectionPlan(lifeBookInput, { version: 1 });
    expect(lb[0].targetChars).toBe(4400);
    expect(lb[1].targetChars).toBe(4000);
    expect(lb.map((s) => s.minChars)).toEqual(lbV1.map((s) => s.minChars));
    const lf = buildSectionPlan(lifeFortuneInput);
    expect(lf[0].targetChars).toBe(4800);
    expect(lf[1].targetChars).toBe(4400);
  });

  // 2026-11-08 분량 넉넉: V2 프롬프트는 게이트보다 높은 최소와 소단락별 최소를 밝히고, 토큰은 목표+여유를 담는다.
  test("V2 프롬프트는 넉넉한 최소·소단락 최소를 밝히고 V1 프롬프트 줄은 그대로다", () => {
    const lf = buildSectionPlan(lifeFortuneInput);
    const chapter = buildSectionPrompt(lifeFortuneInput, {}, lf[1], "");
    expect(chapter).toContain("content 는 공백 제외 최소 3400자 이상(목표 4400자 안팎)");
    expect(chapter).toContain("최소 3400자 이상, 4400자 안팎으로 넉넉하게 씁니다");
    expect(chapter).toContain("소단락마다 최소 800자 이상씩");
    const expert = buildSectionPrompt(lifeFortuneInput, {}, lf.find((s) => s.kind === "expert"), "");
    expect(expert).toContain("최소 1600자 이상, 목표 2000자 안팎");
    for (const section of lf.filter((s) => s.kind !== "frame")) {
      expect(section.maxOutputTokens).toBeGreaterThanOrEqual(Math.min(10000, tokensRequiredForChars(section.targetChars) + 1500));
    }
    const v1 = buildSectionPrompt(lifeFortuneInput, {}, buildSectionPlan(lifeFortuneInput, { version: 1 })[1], "");
    expect(v1).toContain("content 는 공백 제외 최소 2400자 이상(목표 3000자 안팎)");
    expect(v1).not.toContain("넉넉하게 씁니다");
  });

  test("V2 조립은 앞 장과 같은 문장을 뒤 장에서 지우고, 하한 밑으로 줄면 원문을 둔다", () => {
    const repeated = "윤달이 펼친 책장 위에서 이 사람은 늘 먼저 손을 내밀고 끝까지 책임을 지는 쪽을 고릅니다.";
    for (const version of [1, 2]) {
      const plan = buildSectionPlan(lifeBookInput, { version });
      const sections = buildSectionsAtTarget(plan);
      sections["chapter-1"].body.content = `${repeated}\n\n${sections["chapter-1"].body.content}`;
      sections["chapter-2"].body.content = `${sections["chapter-2"].body.content}\n\n${repeated}`;
      const report = assembleReport(lifeBookInput, plan, sections);
      expect(report.chapters[1].content.includes(repeated)).toBe(version === 1);
      expect(report.chapters[0].content).toContain(repeated);
      expect(sections["chapter-2"].body.content).toContain(repeated);
    }
    const plan = buildSectionPlan(lifeBookInput);
    const sections = buildSectionsAtTarget(plan);
    sections["chapter-1"].body.content = `${repeated}\n\n${sections["chapter-1"].body.content}`;
    sections["chapter-2"].body.content = `${filler("짧은장", plan[1].minChars - 10)}\n\n${repeated}`;
    expect(assembleReport(lifeBookInput, plan, sections).chapters[1].content).toContain(repeated);
  });
});

describe("조립본이 품질 게이트를 통과한다", () => {
  test("총운: 각 섹션이 목표를 채우면 이슈가 0이다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const report = assembleReport(lifeFortuneInput, plan, buildSectionsAtTarget(plan));
    const issues = getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput);
    expect(issues).toEqual([]);
  });

  test("인생의 책: 각 섹션이 목표를 채우면 이슈가 0이다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const report = assembleReport(lifeBookInput, plan, buildSectionsAtTarget(plan));
    const issues = getLifeBookReportQualityIssues(JSON.stringify(report), lifeBookInput);
    expect(issues).toEqual([]);
  });

  test("총운 조립본은 30,000자 하한을 실제로 넘는다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const report = assembleReport(lifeFortuneInput, plan, buildSectionsAtTarget(plan));
    expect(reportTotalContentChars(report)).toBeGreaterThanOrEqual(30000);
  });
});

describe("결손은 책임 섹션에만 매핑된다", () => {
  test("3장만 짧으면 chapter-3 만 다시 쓴다 (전체 재생성 금지)", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const sections = buildSectionsAtTarget(plan);
    sections["chapter-3"] = { ...sections["chapter-3"], body: { ...sections["chapter-3"].body, content: filler("chapter-3", 300) }, chars: 300 };
    const report = assembleReport(lifeFortuneInput, plan, sections);
    const issues = getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput);
    expect(issues).toContain("chapter_3_content_too_short");
    expect(mapIssuesToSections(issues, plan, sections).targets).toContain("chapter-3");
  });

  test("깊은 판독 2의 빈 evidenceRefs 는 조립 때 기본값으로 채우고, 이슈가 오면 expert-2 로 매핑된다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const sections = buildSectionsAtTarget(plan);
    sections["expert-2"] = { ...sections["expert-2"], body: { ...sections["expert-2"].body, evidenceRefs: [] } };
    const report = assembleReport(lifeFortuneInput, plan, sections);
    const issues = getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput);
    expect(issues).not.toContain("expert_reading_2_evidence_refs_missing");
    expect(report.expertReadings[1].evidenceRefs.length).toBeGreaterThanOrEqual(2);
    expect(mapIssuesToSections(["expert_reading_2_evidence_refs_missing"], plan, sections).targets).toEqual(["expert-2"]);
  });

  test("분량 초과는 재생성 대상이 아니라 절단(trimOnly)으로 해소한다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const sections = buildSectionsAtTarget(plan, { scale: 2.4 });
    const report = assembleReport(lifeFortuneInput, plan, sections);
    const issues = getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput);
    expect(issues).toContain("total_content_too_long");
    const mapped = mapIssuesToSections(issues, plan, sections);
    expect(mapped.trimOnly).toBe(true);
  });

  test("14만자를 넘는 조립본도 JSON 으로 판독한다 — 분량이 많다는 이유로 report_json_missing 이 되지 않는다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const text = JSON.stringify(assembleReport(lifeFortuneInput, plan, buildSectionsAtTarget(plan, { scale: 5.5 })));
    expect(text.length).toBeGreaterThan(140000);
    expect(getLifeBookReportQualityIssues(text, lifeFortuneInput)).toEqual(["total_content_too_long"]);
  });
});

describe("사주 슬라이스", () => {
  test("섹션이 참조하는 루트만 실어 보내 입력 토큰을 줄인다", () => {
    const saju = {
      dayMaster: "경",
      monthPillar: "신사",
      seasonalBalance: { monthBranch: "사" },
      majorLuck: { cycles: new Array(10).fill({ pillar: "무자" }) },
      yearlyLuck: new Array(5).fill({ year: 2026 }),
      fortuneFacts: { readingBase: { dayMaster: "경" } },
    };
    const slice = pickSajuSlice(saju, ["dayMaster", "monthPillar", "seasonalBalance"]);
    expect(slice.dayMaster).toBe("경");
    expect(slice.majorLuck).toBeUndefined();
    expect(JSON.stringify(slice).length).toBeLessThan(JSON.stringify(saju).length);
  });
});

describe("섹션 프롬프트", () => {
  test("한 조각만 요청하고 다른 장을 쓰지 말라고 명시한다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const prompt = buildSectionPrompt(lifeFortuneInput, {}, plan[0], "");
    expect(prompt).toContain("다른 장은 쓰지 마세요");
    expect(prompt).toContain(plan[0].title);
  });

  test("digest 가 있으면 중복 금지 지시를 함께 싣는다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const prompt = buildSectionPrompt(lifeFortuneInput, {}, plan[1], "- 1장: 앞 문장");
    expect(prompt).toContain("같은 문장·같은 결론을 반복하지 마세요");
  });
});

test('individual length exceptions keep total and structural gates', () => {
  const plan = buildSectionPlan(lifeFortuneInput);
  const sections = buildSectionsAtTarget(plan);
  const report = assembleReport(lifeFortuneInput, plan, sections);
  report.chapters[0].content = '짧아도 장의 의미를 전달하는 본문입니다.';
  const options = { lengthAcceptedIds: new Set(['chapter-1']) };
  expect(getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput)).toContain('chapter_1_content_too_short');
  expect(getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput, options)).toEqual([]);
  report.chapters[0].summary = '';
  expect(getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput, options)).toContain('chapter_1_summary_missing');
  for (const row of report.chapters) row.content = '작은 본문';
  expect(getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput, { lengthAcceptedIds: new Set(plan.map(row => row.id)) })).toContain('total_content_too_short');
});
test('section lengths count body characters excluding spaces', () => {
  const plan = buildSectionPlan(lifeFortuneInput);
  const report = assembleReport(lifeFortuneInput, plan, buildSectionsAtTarget(plan));
  report.chapters[0].content = ('본문 ' + ' '.repeat(20)).repeat(100);
  expect(getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput)).toContain('chapter_1_content_too_short');
});

test('short life-book candidates retain structure, evidence and repetition checks', () => {
  const section = buildSectionPlan(lifeFortuneInput)[0];
  const valid = { title: section.title, summary: '요약', content: '선택의 의미를 일상에서 관찰해 보는 시기입니다.', advice: ['하나', '둘', '셋'], evidenceRefs: section.evidenceRefs };
  const accepts = body => __lifeBookAiTestUtils.lifeBookSectionValid(section, body, lifeFortuneInput);
  expect(accepts(valid)).toBe(true);
  expect(accepts({ ...valid, content: '   ' })).toBe(false);
  expect(accepts({ ...valid, summary: '' })).toBe(false);
  expect(accepts({ ...valid, evidenceRefs: ['invented.path'] })).toBe(false);
  // 실측 2026-11-08: 세운 장은 배열 첨자 경로로 근거를 단다. 루트가 정본이면 받고, 지어낸 루트는 첨자가 있어도 막는다.
  expect(accepts({ ...valid, evidenceRefs: ['yearlyLuck[0].pillar', 'yearlyLuck[1].natalInteractions', 'majorLuck.cycles[4].pillar'] })).toBe(true);
  expect(accepts({ ...valid, evidenceRefs: ['yearlyLuck[0].pillar', 'invented[0].path', 'majorLuck.currentCycle'] })).toBe(false);
  expect(accepts({ ...valid, content: '선택의 의미를 일상에서 관찰하면서 상대의 속도를 돌아보고 작은 행동으로 확인하는 과정이 필요합니다. '.repeat(60) })).toBe(false);
});

test('every forbidden term is cleaned, not only the first, and 시스템 keeps the sentence intact', () => {
  const cleaned = __lifeBookAiTestUtils.cleanForbiddenResult('새로운 시스템을 구축합니다. 다시 시스템을 다듬고 AI 이야기는 빼며 AI 도 뺍니다.');
  expect(cleaned).toBe('새로운 기반을 구축합니다. 다시 기반을 다듬고  이야기는 빼며  도 뺍니다.');
});

// 🔴 R9 (2026-10-10): 본문이 생년월일을 되짚었다. 프롬프트에 원값이 세 경로로 들어갔다.
// 원값을 아예 보내지 않고, 그래도 나오면 결정적으로 지운다.
describe("출생값 0건", () => {
  const birthTokens = (birth) => {
    const [y, m, d] = birth.birthDate.split("-");
    const [hh, mm] = birth.birthTime.split(":");
    return [birth.birthDate, `${y}.${m}.${d}`, `${y}/${m}/${d}`, `${y}년 ${Number(m)}월 ${Number(d)}일`, `${y}년 ${m}월 ${d}일`,
      `${Number(m)}월 ${Number(d)}일`, `${y}년생`, birth.birthTime, `${hh}시 ${mm}분`, `${Number(hh)}시 ${Number(mm)}분`];
  };

  test.each([["lifeFortune", lifeFortuneInput], ["lifeBook", lifeBookInput]])("%s: 15개 섹션 프롬프트 모두 출생값·이름이 없다", (_type, input) => {
    const saju = calculateLifeBookAiSaju(input.birthInfo);
    for (const section of buildSectionPlan(input)) {
      const prompt = buildSectionPrompt(input, pickSajuSlice(saju, section.evidenceRefs), section, "");
      const hits = birthTokens(input.birthInfo).filter((token) => prompt.includes(token));
      expect({ section: section.id, hits }).toEqual({ section: section.id, hits: [] });
      expect(prompt).not.toContain(input.birthInfo.name);
      expect(prompt).toContain("성별");
      expect(prompt).toContain("출생시각: 입력됨");
    }
  });

  test("calculationMeta 는 시각 미상 여부만 남긴다", () => {
    const saju = calculateLifeBookAiSaju({ ...birthInfo, birthTime: "", birthTimeUnknown: true });
    const slice = pickSajuSlice(saju, ["calculationMeta.timeUnknown"]);
    expect(slice.calculationMeta).toEqual({ timeUnknown: true });
  });

  test("본문에 나온 출생값은 결정적으로 지운다", () => {
    const text = `당신이 태어난 ${"1990년 5월 15일"}은 봄입니다. ${"1990-05-15"} ${"1990.05.15"} 기록, ${"5월 15일생"}, ${"1990년생"}인 당신은 오전 ${"8시 30분"}에, 즉 ${"08:30"} 에 태어났습니다.`;
    const scrubbed = scrubBirthValues(text, birthInfo);
    expect(birthTokens(birthInfo).filter((token) => scrubbed.includes(token))).toEqual([]);
    expect(scrubbed).toContain("당신이 태어난 그날은 봄입니다.");
    expect(scrubBirthValues("2026년 5월 15일과 1990년대, 8시 30분 사이 무관한 숫자", { ...birthInfo, birthDate: "1991-06-16", birthTime: "09:10" }))
      .toBe("2026년 5월 15일과 1990년대, 8시 30분 사이 무관한 숫자");
  });

  test("섹션 본문 전 필드를 지우고, 프레임은 profileSummary 를 받지 않는다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const frame = plan.find((section) => section.kind === "frame");
    const body = scrubSectionBody({ title: "1990년 5월 15일의 책", coreSummary: { oneLine: "08:30 의 사람" }, advice: ["1990-05-15 를 기억"] }, birthInfo);
    expect(JSON.stringify(body)).not.toMatch(/1990|08:30/);
    expect(buildSectionPrompt(lifeBookInput, {}, frame, "")).not.toContain("profileSummary");
  });
});


describe("인생 총운 판 3(장별 두 번 생성)", () => {
  const planV3 = () => buildSectionPlan(lifeFortuneInput, { version: 3 });

  test("장 10개가 a·b 반쪽 20개로 나뉘어 25섹션이 되고, 웨이브 상한은 판 길이를 따른다", () => {
    const plan = planV3();
    const halves = plan.filter((s) => s.kind === "chapter");
    expect(plan).toHaveLength(25);
    expect(halves.map((s) => s.id).slice(0, 4)).toEqual(["chapter-1-a", "chapter-1-b", "chapter-2-a", "chapter-2-b"]);
    expect(halves.every((s) => s.planVersion === 3 && s.chapterId === `chapter-${s.index + 1}` && s.minChars === 1200)).toBe(true);
    expect(halves.filter((s) => s.questionOwner).map((s) => s.id)).toEqual(["chapter-1-a"]);
    expect(halves.find((s) => s.id === "chapter-2-b").targetChars).toBe(2200);
    // L1(2026-11-20): 모든 조각이 시도 4회를 다 쓸 수 있게 판 길이 × 4 + 2.
    expect(generationWaveCap(plan)).toBe(102);
    expect(generationWaveCap(buildSectionPlan(lifeFortuneInput))).toBe(62);
    expect(buildSectionPlan(lifeBookInput, { version: 3 })).toHaveLength(15);
  });

  test("조립하면 반쪽이 이어 붙은 장 10개가 되고 게이트를 통과한다", () => {
    const plan = planV3();
    const sections = buildSectionsAtTarget(plan);
    const report = assembleReport(lifeFortuneInput, plan, sections);
    expect(report.chapters.map((c) => c.chapterNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(report.chapters[1].content).toBe(`${sections["chapter-2-a"].body.content}

${sections["chapter-2-b"].body.content}`);
    expect(report.chapters[1].summary).toBe(sections["chapter-2-a"].body.summary);
    expect(getLifeBookReportQualityIssues(JSON.stringify(report), lifeFortuneInput, lifeBookLengthOptions(plan, sections))).toEqual([]);
    expect(lifeBookLengthOptions(plan, sections).lengthAcceptedIds.has("chapter-2")).toBe(true);
  });

  test("장 이슈는 통과 못 한 반쪽, 둘 다 통과면 더 짧은 반쪽으로 간다", () => {
    const plan = planV3();
    const sections = buildSectionsAtTarget(plan);
    sections["chapter-3-a"] = { ...sections["chapter-3-a"], chars: 100 };
    expect(mapIssuesToSections(["chapter_3_content_too_short"], plan, sections).targets).toEqual(["chapter-3-a"]);
    sections["chapter-3-b"] = { ...sections["chapter-3-b"], ok: false };
    expect(mapIssuesToSections(["chapter_3_title_mismatch"], plan, sections).targets).toEqual(["chapter-3-b"]);
  });

  test("뒤 반 프롬프트에는 반쪽 안내와 앞 반 요지가 들어간다", () => {
    const plan = planV3();
    const sections = buildSectionsAtTarget(plan);
    const saju = calculateLifeBookAiSaju(birthInfo);
    const a = plan.find((s) => s.id === "chapter-4-a");
    const b = plan.find((s) => s.id === "chapter-4-b");
    const priorHalf = buildPriorHalfExcerpt(plan, sections, b);
    expect(priorHalf).toContain(sections["chapter-4-a"].body.content.slice(-50));
    expect(buildPriorHalfExcerpt(plan, sections, a)).toBe("");
    const promptB = buildSectionPrompt(lifeFortuneInput, pickSajuSlice(saju, b.evidenceRefs), b, "", { priorHalf });
    expect(promptB).toContain("뒤 반입니다");
    expect(promptB).toContain(priorHalf);
    expect(buildSectionPrompt(lifeFortuneInput, pickSajuSlice(saju, a.evidenceRefs), a, "")).toContain("앞 반입니다");
  });

  test("뒤 반이 앞 반 문장을 다시 쓰면 검증 전에 그 문장을 뺀다", () => {
    const plan = planV3();
    const first = "당신의 일간은 땅의 기운이라 만물을 품고 길러 내는 성정이 깊습니다.";
    const sections = { "chapter-2-a": { ok: true, body: { content: `${first} 그 성정은 관계 속에서 먼저 드러납니다, 오래 지켜본 사람일수록 그 깊이를 압니다.` } } };
    const result = { ok: true, body: { content: `${first} 이제 시기를 보면 서른 중반의 대운이 선택의 문을 엽니다, 그때는 일의 자리를 먼저 다지세요.` }, chars: 0 };
    dropPriorHalfRepeats(plan, sections, plan.find((s) => s.id === "chapter-2-b"), result);
    expect(result.body.content).not.toContain(first);
    expect(result.body.content).toContain("서른 중반");
    const untouched = { ok: true, body: { content: first } };
    dropPriorHalfRepeats(plan, sections, plan.find((s) => s.id === "chapter-2-a"), untouched);
    expect(untouched.body.content).toBe(first);
  });

});

// S16(2026-11-19): 전체가 완성돼야 전달한다. 분량은 완전성에 들지 않는다.
describe("완전성 판정(S16)", () => {
  const plans = () => [
    [lifeFortuneInput, buildSectionPlan(lifeFortuneInput, { version: 3 })],
    [lifeFortuneInput, buildSectionPlan(lifeFortuneInput)],
    [lifeBookInput, buildSectionPlan(lifeBookInput)],
    [lifeBookInput, buildSectionPlan(lifeBookInput, { version: 1 })],
  ];

  test("모든 판에서 필수 장·판독·프레임이 다 차면 완성이고, 짧아도 완성이다", () => {
    for (const [input, plan] of plans()) {
      expect(isLifeBookComplete(assembleReport(input, plan, buildSectionsAtTarget(plan)))).toBe(true);
      expect(isLifeBookComplete(assembleReport(input, plan, buildSectionsAtTarget(plan, { scale: 0.1 })))).toBe(true);
    }
  });

  test("장 하나가 빠지거나 요약·조언이 비거나 판독·프레임이 없으면 미완성이다", () => {
    for (const [input, plan] of plans()) {
      // 리포트만 보는 판정이다(V3 반쪽 결손은 handleStart 의 계획 단위 게이트가 막는다).
      const missing = buildSectionsAtTarget(plan);
      for (const section of plan.filter(row => row.kind === "chapter" && row.index === 4)) delete missing[section.id];
      expect(isLifeBookComplete(assembleReport(input, plan, missing))).toBe(false);
      const noSummary = buildSectionsAtTarget(plan);
      for (const section of plan.filter(row => row.kind === "chapter" && row.index === 2)) noSummary[section.id].body.summary = "";
      expect(isLifeBookComplete(assembleReport(input, plan, noSummary))).toBe(false);
      const noAdvice = buildSectionsAtTarget(plan);
      for (const section of plan.filter(row => row.kind === "chapter" && row.index === 6)) noAdvice[section.id].body.advice = [];
      expect(isLifeBookComplete(assembleReport(input, plan, noAdvice))).toBe(false);
      const noExpert = buildSectionsAtTarget(plan); delete noExpert["expert-3"];
      expect(isLifeBookComplete(assembleReport(input, plan, noExpert))).toBe(false);
      const noFrame = buildSectionsAtTarget(plan); delete noFrame.frame;
      expect(isLifeBookComplete(assembleReport(input, plan, noFrame))).toBe(false);
    }
    expect(isLifeBookComplete(null)).toBe(false);
  });

  test("정체 설정자 훅은 저장된 reportJson 의 완전성을 그대로 따른다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const complete = assembleReport(lifeBookInput, plan, buildSectionsAtTarget(plan));
    expect(isStuckDeliveryComplete({ status: "delivery_pending", llmMeta: { reportJson: complete } })).toBe(true);
    expect(isStuckDeliveryComplete({ status: "delivery_pending", llmMeta: { reportJson: { ...complete, chapters: complete.chapters.slice(0, 9) } } })).toBe(false);
    expect(isStuckDeliveryComplete({ status: "delivery_pending", llmMeta: {} })).toBe(false);
  });

  test("빈 프레임은 통과하지 않아 다시 쓴다", () => {
    const frame = buildSectionPlan(lifeBookInput).find(section => section.kind === "frame");
    expect(lifeBookSectionValid(frame, { title: "인생의 책", finalMessage: "", coreSummary: { oneLine: "" } }, lifeBookInput)).toBe(false);
    expect(lifeBookSectionValid(frame, { finalMessage: "다음 장이 열립니다." }, lifeBookInput)).toBe(true);
  });

  test("반복·근거·제목·분량은 가벼운 결손, 빈 필드·금칙어·누락은 막는 결손이다", () => {
    for (const issue of ["duplicate_narrative:4", "chapter_2_evidence_refs_missing", "expert_reading_1_evidence_refs_missing", "chapter_3_title_mismatch", "life_fortune_title_missing", "chapter_1_content_too_short", "total_content_too_short", "total_content_too_long"]) {
      expect(isLifeBookSoftIssue(issue)).toBe(true);
    }
    for (const issue of ["forbidden_terms", "chapter_3_summary_missing", "chapter_2_content_missing", "chapter_count_mismatch", "expert_reading_2_guidance_missing", "report_json_missing", "empty_result", "expert_reading_count_too_short"]) {
      expect(isLifeBookSoftIssue(issue)).toBe(false);
    }
  });

  test("반복 문장은 반려 대신 지우고, 인생 총운 장 제목은 정본으로 맞춘다", () => {
    const plan = buildSectionPlan(lifeFortuneInput);
    const repeated = "당신의 일간은 땅의 기운이라 만물을 품고 길러 내는 성정이 깊습니다.";
    const sections = { "chapter-1": { ok: true, body: { content: `${repeated} 그 성정은 관계에서 먼저 드러납니다, 오래 본 사람일수록 압니다.` } } };
    const section = plan.find(row => row.id === "chapter-2");
    const result = { ok: true, chars: 0, body: { title: "엉뚱한 제목", content: `${repeated} 이제 서른 중반의 대운이 선택의 문을 엽니다, 그때는 일의 자리를 먼저 다지세요.` } };
    scrubLifeBookSectionResult(plan, sections, section, result, lifeFortuneInput);
    expect(result.body.content).not.toContain(repeated);
    expect(result.body.content).toContain("서른 중반");
    expect(result.chars).toBeGreaterThan(0);
    expect(result.body.title).toContain(section.title);
  });

  test("2번째 시도부터 하한 0.6배 이상이면 분량 보강을 하지 않는다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const target = plan.find(section => section.id === "chapter-3");
    const sections = buildSectionsAtTarget(plan, { scale: 3 });
    const short = filler("chapter-3-retry", Math.ceil(target.minChars * 0.65));
    sections["chapter-3"] = { ...sections["chapter-3"], attempts: 2, chars: short.length, body: { ...sections["chapter-3"].body, content: short } };
    expect(lifeBookLengthBoostTarget(plan, sections)).toBe(null);
    sections["chapter-3"].attempts = 1;
    expect(lifeBookLengthBoostTarget(plan, sections)).toBe("chapter-3");
    const tiny = filler("chapter-3-tiny", Math.floor(target.minChars * 0.4));
    sections["chapter-3"] = { ...sections["chapter-3"], attempts: 2, body: { ...sections["chapter-3"].body, content: tiny } };
    expect(lifeBookLengthBoostTarget(plan, sections)).toBe("chapter-3");
  });

  test("완성 전 응답은 본문 없이 진행 표시만, 완성 뒤에만 본문을 낸다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const reportJson = assembleReport(lifeBookInput, plan, buildSectionsAtTarget(plan));
    const doc = { id: "s1", status: "partial", title: "제목", keywords: ["k"], messages: [{ role: "assistant", content: "본문" }],
      llmMeta: { plan, sections: { "chapter-1": { ok: true } }, reportJson, degraded: true } };
    for (const status of ["generating", "partial", "delivery_pending", "generation_failed"]) {
      const out = publicSession({ ...doc, status });
      expect(out.reportJson).toBe(null); expect(out.messages).toEqual([]); expect(out.title).toBe(""); expect(out.keywords).toEqual([]);
      expect(out.progress).toEqual({ completed: 1, total: plan.length }); expect(out.resumeSessionId).toBe("s1"); expect(out.saved).toBe(false);
    }
    const done = publicSession({ ...doc, status: "completed" });
    expect(done.reportJson).toEqual(reportJson); expect(done.messages[0].content).toBe("본문"); expect(done.title).toBe("제목"); expect(done.saved).toBe(true);
    // 예전 저하 전달로 완료된 기록은 그대로 다시 열린다.
    expect(done.degraded).toBe(true);
  });
});

describe("근거 경로 정규화(모든 판)", () => {
  test("접두어를 떼고, 허용 밖 루트는 버리고, 모자라면 기본값으로 채운다", () => {
    expect(normalizeEvidenceRefs(["$.sajuResult.dayMaster", "saju.monthPillar.branch", "sajuAuthority.dayMaster", "dayMaster"], ["yearPillar", "hourPillar"], 3))
      .toEqual(["dayMaster", "monthPillar.branch", "yearPillar"]);
    expect(normalizeEvidenceRefs([], ["yearPillar", "hourPillar", "dayPillar"], 2)).toEqual(["yearPillar", "hourPillar", "dayPillar"]);
  });
});

// 2026-12-16 consultation-voice 2.4-0 의도 변경: 공통 레이어(추론 계약·페르소나·소단락·자미 맥락)의 면책·유보 지시를 걷어 내 모든 판의 해시를 다시 쟀다.
test("판 1·2 프롬프트 바이트는 바뀌지 않는다(sha256 고정)", () => {
  // Keep the five yearly rows used when the 2026-12-16 prompt fixtures were recorded.
  const saju = calculateLifeBookAiSaju(birthInfo, { year: 2026 });
  const hashOf = ({ consultationType }, version) => {
    const input = { consultationType, topic: "전체", birthInfo };
    const hash = createHash("sha256");
    for (const section of buildSectionPlan(input, { version })) hash.update(buildSectionPrompt(input, pickSajuSlice(saju, section.evidenceRefs), section, "- 앞: 문장"));
    return hash.digest("hex");
  };
  expect(hashOf(lifeFortuneInput, 1)).toBe("b27b826a8d2e6e3fc157c5473a6c4841c34cd5267e2ec60b6667b7488dfceaab");
  expect(hashOf(lifeFortuneInput, 2)).toBe("bdb8eb57ebac837e122e2add063a58630970243da5115d824c793a74348fa7f8");
  expect(hashOf(lifeBookInput, 1)).toBe("53ec0d265e9e4d9bebc45378cece6e096ea8561784d8a39c9f792e76c2332e81");
});

test("현재 판(총운 V3·인생의 책 V2)은 장이 다루는 시기의 운 판정과 공통 전달 규칙을 싣는다", () => {
  const saju = calculateLifeBookAiSaju(birthInfo);
  const promptFor = (input, version, pick) => {
    const section = buildSectionPlan(input, { version }).find(pick);
    return buildSectionPrompt(input, pickSajuSlice(saju, section.evidenceRefs), section, "");
  };
  const judgementOf = (prompt) => JSON.parse(prompt.split("[운 판정 — luckJudgement")[1].split("\n")[1]);
  const yearly = promptFor(lifeFortuneInput, 3, (s) => s.kind === "chapter" && s.index === 8);
  expect(yearly).toContain(SAJU_LUCK_JUDGEMENT_RULE);
  const yearlyJudgement = judgementOf(yearly);
  expect(yearlyJudgement.natal.yongsin.reason).toBeTruthy();
  expect(yearlyJudgement.periods.filter((row) => /년$/.test(row.label)).map((row) => row.pillar))
    .toEqual(saju.yearlyLuck.map((row) => row.pillar));
  // 대운은 지금과 다음 두 개만 — 평생 대운표를 싣지 않는다.
  expect(yearlyJudgement.periods.filter((row) => /^대운/.test(row.label)).length).toBeLessThanOrEqual(2);
  const natalOnly = judgementOf(promptFor(lifeFortuneInput, 3, (s) => s.kind === "chapter" && s.index === 0));
  expect(natalOnly.periods).toBeUndefined();
  expect(promptFor(lifeBookInput, 2, (s) => s.kind === "chapter" && s.index === 7)).toContain(SAJU_LUCK_JUDGEMENT_RULE);
  expect(promptFor(lifeBookInput, 2, (s) => s.kind === "frame")).not.toContain(SAJU_LUCK_JUDGEMENT_RULE);
});

test('native life-book orders keep original validation, mode pricing keys and normalized input identity', () => {
  const body={idempotencyKey:'native-original-request',birthInfo,focusArea:'overall',consultationType:'lifeBook'};
  const book=nativeLifeBookContract(body);
  expect(book.featureKey).toBe('life-book-ai-consultation');
  expect(book.pricing.amountKRW).toBeGreaterThan(0);
  expect(nativeLifeBookContract({...body,stage:2,paymentId:'untrusted'}).inputHash).toBe(book.inputHash);
  expect(nativeLifeBookContract({...body,topic:'다른 질문'}).inputHash).not.toBe(book.inputHash);
  const fortune=nativeLifeBookContract({...body,consultationType:'lifeFortune'});
  expect(fortune.featureKey).toBe('life-fortune-ai-consultation');
  expect(fortune.inputHash).not.toBe(book.inputHash);
  expect(()=>nativeLifeBookContract({...body,birthInfo:{...birthInfo,birthDate:'not-a-date'}})).toThrow();
});

// L1(2026-11-20, 사용자 원문: "생성 조건과 실패 조건을 너무 어렵게 하지말고 정확한 분량이 아니더라도 전달이 잘되도록해줘").
// 마지막 시도는 반려하지 않고 결정적으로 고친다. 빈 본문만은 고칠 수 없어 실패로 남는다(S16 완전성 유지).
describe("마지막 시도 결정적 교정(L1)", () => {
  const prose = "첫 문장은 타고난 기운을 짚습니다. 둘째 문장은 관계의 흐름을 봅니다.\n\n마지막 문단은 생활의 순서를 정리하세요. 작은 약속부터 지키세요. 쉬는 날을 먼저 정하세요.";

  test("장: 비어 있는 요약·조언을 본문에서 채우고 마지막 시도 판정을 통과한다", () => {
    for (const input of [lifeBookInput, lifeFortuneInput]) {
      const plan = buildSectionPlan(input);
      const section = plan.find(row => row.id === "chapter-3");
      const result = { ok: true, chars: 10, body: { chapterNumber: 3, title: "엉뚱한 제목", summary: "", content: prose, advice: [], evidenceRefs: [...section.evidenceRefs] } };
      expect(lifeBookSectionValid(section, result.body, input, { lastChance: true })).toBe(false);
      repairLifeBookSectionResult(plan, {}, section, result, input);
      expect(result.body.summary).toBe("첫 문장은 타고난 기운을 짚습니다.");
      expect(result.body.advice.length).toBeGreaterThanOrEqual(input === lifeFortuneInput ? 3 : 1);
      expect(result.body.advice.every(Boolean)).toBe(true);
      expect(result.ok).toBe(true);
      expect(lifeBookSectionValid(section, result.body, input, { lastChance: true })).toBe(true);
    }
  });

  test("장: 목록 항목이 있으면 조언으로 먼저 쓴다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const section = plan.find(row => row.id === "chapter-2");
    const result = { ok: true, body: { title: section.title, summary: "요약", content: `${prose}\n- 아침마다 하루 계획을 적으세요.\n- 저녁에는 정리하세요.`, advice: [] } };
    repairLifeBookSectionResult(plan, {}, section, result, lifeBookInput);
    expect(result.body.advice).toEqual(["아침마다 하루 계획을 적으세요.", "저녁에는 정리하세요."]);
    expect(result.body.summary).toBe("요약");
  });

  test("판독: 비어 있는 지침과 제목을 채운다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const section = plan.find(row => row.kind === "expert");
    const result = { ok: true, body: { title: "", content: prose, guidance: [] } };
    repairLifeBookSectionResult(plan, {}, section, result, lifeBookInput);
    expect(result.body.title).toBe(section.title);
    expect(result.body.guidance.length).toBeGreaterThan(0);
    expect(lifeBookSectionValid(section, result.body, lifeBookInput, { lastChance: true })).toBe(true);
  });

  test("프레임: 빈 마무리·한 줄 요약을 10장 요약(없으면 1장 첫 문장)으로 채운다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const frame = plan.find(row => row.kind === "frame");
    const sections = buildSectionsAtTarget(plan);
    const result = { ok: true, body: { title: "", subtitle: "", coreSummary: { oneLine: "" }, finalMessage: "" } };
    repairLifeBookSectionResult(plan, sections, frame, result, lifeBookInput);
    expect(result.body.finalMessage).toBe(sections["chapter-10"].body.summary);
    expect(result.body.coreSummary.oneLine).toBe(sections["chapter-10"].body.summary);
    expect(result.body.title).toBeTruthy();
    expect(lifeBookSectionValid(frame, result.body, lifeBookInput, { lastChance: true })).toBe(true);
    delete sections["chapter-10"];
    sections["chapter-1"].body.content = "1장 첫 문장입니다. 다음 문장입니다.";
    const noBody = { ok: false, body: null, error: "SECTION_JSON_MISSING" };
    repairLifeBookSectionResult(plan, sections, frame, noBody, lifeBookInput);
    expect(noBody.body.finalMessage).toBe("1장 첫 문장입니다.");
    expect(noBody.ok).toBe(true);
  });

  test("금칙어가 든 문장만 빼고 나머지는 전달한다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const section = plan.find(row => row.id === "chapter-4");
    const result = { ok: true, body: { title: section.title, summary: "요약", content: `${prose}\nAI 가 쓴 문장은 빠집니다. 남는 문장은 그대로 있습니다.`, advice: ["하나"] } };
    expect(lifeBookSectionValid(section, result.body, lifeBookInput, { lastChance: true })).toBe(false);
    repairLifeBookSectionResult(plan, {}, section, result, lifeBookInput);
    expect(result.body.content).not.toMatch(/\bAI\b/);
    expect(result.body.content).toContain("남는 문장은 그대로 있습니다.");
    expect(lifeBookSectionValid(section, result.body, lifeBookInput, { lastChance: true })).toBe(true);
  });

  test("빈 본문은 고칠 수 없어 실패로 남는다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const section = plan.find(row => row.id === "chapter-5");
    const result = { ok: false, body: { title: section.title, summary: "", content: "", advice: [] } };
    repairLifeBookSectionResult(plan, {}, section, result, lifeBookInput);
    expect(result.ok).toBe(false);
    expect(lifeBookSectionValid(section, result.body, lifeBookInput, { lastChance: true })).toBe(false);
    const failed = { ok: false, body: null, failure: { code: "LLM_PROVIDER_UNAVAILABLE" } };
    repairLifeBookSectionResult(plan, buildSectionsAtTarget(plan), plan.find(row => row.kind === "frame"), failed, lifeBookInput);
    expect(failed.body).toBe(null);
  });

  test("반복 문장 검사는 마지막 시도에서 건너뛴다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const section = plan.find(row => row.id === "chapter-6");
    const line = "같은 문장이 여러 번 되풀이되어 본문을 채우고 있으며 이 문장은 충분히 길게 이어집니다.";
    const body = { title: section.title, summary: "요약", content: Array.from({ length: 12 }, () => line).join(" "), advice: ["하나"] };
    expect(lifeBookSectionValid(section, body, lifeBookInput)).toBe(false);
    expect(lifeBookSectionValid(section, body, lifeBookInput, { lastChance: true })).toBe(true);
  });

  test("깨지거나 잘린 JSON 에서도 본문을 살린다", () => {
    expect(salvageLifeBookSectionJson('{"title":"3장","summary":"요약","content":"완결된 본문입니다."}')).toEqual({ title: "3장", summary: "요약", content: "완결된 본문입니다." });
    const truncated = salvageLifeBookSectionJson('{"title":"3장","summary":"요약","content":"첫 문장은 끝났습니다.\n둘째 문장도 끝났습니다. 셋째 문장은 중간에서 잘');
    expect(truncated.title).toBe("3장");
    expect(truncated.summary).toBe("요약");
    expect(truncated.content).toBe("첫 문장은 끝났습니다.\n둘째 문장도 끝났습니다.");
    expect(salvageLifeBookSectionJson("그냥 산문으로 온 답입니다. 둘째 문장입니다.")).toEqual({ content: "그냥 산문으로 온 답입니다. 둘째 문장입니다." });
    expect(salvageLifeBookSectionJson("")).toBe(null);
  });

  test("책 단위 금칙어 검사는 사용자 입력(profileSummary)을 보지 않는다", () => {
    const plan = buildSectionPlan(lifeBookInput);
    const input = { ...lifeBookInput, birthInfo: { ...birthInfo, name: "AI 시스템" } };
    const report = assembleReport(input, plan, buildSectionsAtTarget(plan));
    expect(report.profileSummary.name).toBe("AI 시스템");
    expect(isLifeBookComplete(report)).toBe(true);
    expect(getLifeBookReportQualityIssues(JSON.stringify(report), input, lifeBookLengthOptions(plan, buildSectionsAtTarget(plan)))).not.toContain("forbidden_terms");
    // 모델이 쓴 본문의 금칙어는 그대로 막는다.
    report.finalMessage = "AI 가 쓴 마무리";
    expect(isLifeBookComplete(report)).toBe(false);
  });
});

// Trait-First(게이트 B): 인생의 책 1장(타고난 사주의 원형)에만. 인생 총운·승인 명식 경로·나머지 장은 바이트 그대로.
describe("Trait-First (TRAIT_FIRST_SAJU)", () => {
  const block = "[타고난 성향 핵심 근거]";
  const ON = { traitFirst: "v1", traitSeed: "u1|life-book-ai" };
  const all = (input, version) => buildSectionPlan(input, version ? { version } : undefined);

  test("OFF·비대상은 모든 판의 모든 섹션 프롬프트가 그대로다", () => {
    const saju = calculateLifeBookAiSaju(birthInfo);
    for (const [input, versions] of [[lifeFortuneInput, [1, 2, 3]], [lifeBookInput, [1, 2]]]) for (const version of versions) {
      for (const section of all(input, version)) {
        const slice = pickSajuSlice(saju, section.evidenceRefs);
        const off = buildSectionPrompt(input, slice, section, "");
        expect(off).not.toContain(block);
        expect(buildSectionPrompt(input, slice, section, "", { traitFirst: null })).toBe(off);
        const on = buildSectionPrompt(input, slice, section, "", ON);
        const target = input === lifeBookInput && section.kind === "chapter" && section.index === 0;
        if (!target) expect({ id: section.id, same: on === off }).toEqual({ id: section.id, same: true });
      }
    }
  });

  test("고정된 v1 은 인생의 책 1장에만 근거 블록을 넣고, 블록을 빼면 OFF 프롬프트와 같다", () => {
    const saju = calculateLifeBookAiSaju(birthInfo);
    const section = all(lifeBookInput).find((s) => s.kind === "chapter" && s.index === 0);
    const slice = pickSajuSlice(saju, section.evidenceRefs);
    const off = buildSectionPrompt(lifeBookInput, slice, section, "");
    const on = buildSectionPrompt(lifeBookInput, slice, section, "", ON);
    expect(on).toContain(block);
    expect(on).toMatch(/가장 먼저 짚을 성향: .+ 일간/);
    const lines = on.split("\n"), start = lines.indexOf(block);
    const end = lines.findIndex((line, i) => i > start && line.startsWith("사용 규칙: 성향 장은"));
    expect(end).toBeGreaterThan(start);
    expect([...lines.slice(0, start), ...lines.slice(end + 1)].join("\n")).toBe(off);
    // 승인 명식(sajuAuthority) 경로는 제외한다.
    expect(buildSectionPrompt(lifeBookInput, { ...slice, sajuAuthority: { ok: true } }, section, "", ON)).not.toContain(block);
  });
});

// 신살 사실 블록(SAJU_SHINSAL_FACTS_V1): 원국(0장)·대운(7장)·세운(8장)만, 전체 sajuResult 로 계산한다. 나머지와 OFF 는 바이트 그대로.
describe("신살 사실 블록 (SAJU_SHINSAL_FACTS_V1)", () => {
  const { lifeBookShinsalBlock } = __lifeBookAiTestUtils;
  const HEADER = "[신살 계산값 — 서버 계산. 이 목록 밖의 신살은 쓰지 않는다]";
  const all = (input, version) => buildSectionPlan(input, version ? { version } : undefined);
  const count = (text, part) => text.split(part).length - 1;

  test("대상 장만 블록을 만들고, 장마다 다루는 운만 싣는다", () => {
    const saju = calculateLifeBookAiSaju(birthInfo);
    for (const [input, versions] of [[lifeFortuneInput, [1, 2, 3]], [lifeBookInput, [1, 2]]]) for (const version of versions) {
      for (const section of all(input, version)) {
        const block = lifeBookShinsalBlock(saju, section);
        const target = section.kind === "chapter" && [0, 7, 8].includes(section.index);
        expect({ id: section.id, version, on: Boolean(block) }).toEqual({ id: section.id, version, on: target });
        if (!block) continue;
        expect(block.length).toBeLessThanOrEqual(700);
        expect(count(block, HEADER)).toBe(1);
        expect(block.includes("- 대운 ")).toBe(section.index === 7);
        expect(block.includes("- 세운 ")).toBe(section.index === 8);
      }
    }
  });

  test("시간 미상은 시주 신살을 빼고, 계산이 안 되는 명식은 블록만 빠진다", () => {
    const section = all(lifeBookInput).find((s) => s.kind === "chapter" && s.index === 0);
    const unknown = lifeBookShinsalBlock(calculateLifeBookAiSaju({ ...birthInfo, birthTime: "", birthTimeUnknown: true }), section);
    expect(unknown).toContain("출생 시간 미상이라 시주 신살은 계산하지 않았다");
    expect(unknown).not.toMatch(/시지\(|시간\(|시주\(/);
    expect(lifeBookShinsalBlock({ yearPillar: "XX" }, section)).toBe("");
    expect(lifeBookShinsalBlock(null, section)).toBe("");
  });

  test("OFF 는 모든 판의 프롬프트가 그대로고, ON 은 블록 한 번만 더한다", () => {
    const saju = calculateLifeBookAiSaju(birthInfo);
    for (const [input, versions] of [[lifeFortuneInput, [1, 2, 3]], [lifeBookInput, [1, 2]]]) for (const version of versions) {
      for (const section of all(input, version)) {
        const slice = pickSajuSlice(saju, section.evidenceRefs);
        const off = buildSectionPrompt(input, slice, section, "");
        expect(buildSectionPrompt(input, slice, section, "", { shinsalFacts: "" })).toBe(off);
        expect(off).not.toContain(HEADER);
        const block = lifeBookShinsalBlock(saju, section);
        if (!block) continue;
        const on = buildSectionPrompt(input, slice, section, "", { shinsalFacts: block });
        expect(count(on, HEADER)).toBe(1);
        expect(on.length - off.length).toBe(block.length + 1);
        expect(on.replace(`${block}\n`, "")).toBe(off);
      }
    }
  });
});
