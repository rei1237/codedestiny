import { getTarotCardImageUrl } from '../../../src/features/fortune-tea-house/lib/tarotCardImageMap';
import {NAKSHATRA_ATTRIBUTES} from '../../../constants/nakshatra-attributes.js';
import {validateDomainFacts} from './shared/consumer-facts';
import type {DomainContext,DomainId} from './shared/contracts';
import {tombReadingRows} from '../../../lib/saju/natal-core/tomb.mjs';

export interface SajuTombEvidence {
  version: string;
  rows: {id:string;status:string;verdict:string;title:string;period:string;description:string;conditions:string[]}[];
  limitations: string[];
}
/** Project stored natal evidence only. Missing evidence in an older purchase stays missing. */
export function storedSajuTombs(value:any):SajuTombEvidence|undefined {
  if(!value || typeof value.version!=='string' || !Array.isArray(value.events))return undefined;
  return {version:value.version,rows:tombReadingRows({events:value.events.filter((row:any)=>row.period?.id==='natal')}),limitations:Array.isArray(value.limitations)?value.limitations:[]};
}

export interface ChartView {
  domain: DomainId;
  title: string;
  groups: { label: string; image?:string; reversed?:boolean; items: { label: string; value: string }[] }[];
  limitations: string[];
  source: string;
  sajuTombs?: SajuTombEvidence;
}
export interface Snapshot {
  id: string;
  profile_id: string;
  user_id: string;
  domain: DomainId;
  as_of: string;
  contexts_json: string;
  chart_json: string;
  engine_version: string;
}
const titles: Record<DomainId, string> = {
  saju: "너의 사주 원국",
  ziwei: "너의 열두 궁",
  sukuyo: "너의 별이 머무는 자리",
  vedic: "너의 라시 차트",
  astrology: "너의 별자리 차트",
  tarot: "너의 카드 배열",
};
const PLANET_KO: Record<string, string> = {
  Sun: "태양", Moon: "달", Mercury: "수성", Venus: "금성", Mars: "화성", Jupiter: "목성", Saturn: "토성",
  Uranus: "천왕성", Neptune: "해왕성", Pluto: "명왕성", Chiron: "키론", NorthNode: "북쪽 노드", SouthNode: "남쪽 노드",
};
/** A placement as the buyer reads it: sign, degree, house and retrograde, never the engine's field names. */
function place(point: any): string {
  const degree = Number(point?.degree);
  return [`${point?.signKo || "미상"}${Number.isFinite(degree) ? ` ${degree.toFixed(1)}도` : ""}`,
    Number.isInteger(point?.house) ? `${point.house}번 하우스` : "", point?.retrograde === true ? "역행" : ""].filter(Boolean).join(" · ");
}
function display(v: unknown): string {
  if (v == null) return "미상";
  if (Array.isArray(v)) return v.map(display).join(" · ");
  if (typeof v === "object")
    return Object.entries(v)
      .map(([k, x]) => `${k}: ${display(x)}`)
      .join(" · ");
  return String(v);
}
export function chartView(c: DomainContext, source = "local"): ChartView {
  validateDomainFacts(c);
  const f = Object.fromEntries(
    c.facts.map((x) => [x.label, x.value]),
  ) as Record<string, any>;
  const groups: ChartView["groups"] = [];
  if(c.domain==='tarot'){for(const card of f.cards||[])groups.push({label:card.positionLabel||({self_view_of_other:'내가 바라보는 상대',other_view_of_relationship:'관계에 대한 상대의 시선 · 상징',other_feeling_toward_me:'상대 감정의 가능성 · 상징',other_romantic_will:'다가올 의지의 가능성',core_block:'관계의 핵심 장애물',short_term_outcome:'가까운 선택의 방향',current:'현재의 상황',inner:'내면의 마음',obstacle:'장애물',external:'주변의 영향',choice:'선택의 갈림길',action:'행동의 방향',cause:'원인',process:'과정',outcome:'결과'} as Record<string,string>)[card.positionKey]||card.positionKey,image:getTarotCardImageUrl(card) || undefined,reversed:card.orientation==='reversed',items:[{label:'카드',value:card.nameKr||card.nameKo||card.name},{label:'방향',value:card.orientation==='reversed'?'역방향':'정방향'}]});source='기존 타로 카드·스프레드 · 서버에서 확정한 배열';}
  else if (c.domain === "saju") {
    ["year", "month", "day", "hour"].forEach((key, i) =>
      groups.push({
        label: ["년주", "월주", "일주", "시주"][i],
        items: [
          { label: "천간·지지", value: display(f.pillars?.[key]) },
          {
            label: "천간 십성",
            value: display(f.tenGodsByPillar?.[key]?.stemTenGod),
          },
          {
            label: "지지 십성",
            value: display(f.tenGodsByPillar?.[key]?.primaryHiddenTenGod),
          },
        ],
      }),
    );
    groups.push({
      label: f.fiveElements?.countBasis === "surface" ? "오행 · 보이는 글자 기준" : "오행 · 월령 가중치 포함",
      items: Object.entries(f.fiveElements?.counts || f.fiveElements || {})
        .filter(([, v]) => typeof v === "number")
        .map(([label, value]) => ({
          label:
            (
              {
                wood: "목",
                fire: "화",
                earth: "토",
                metal: "금",
                water: "수",
              } as Record<string, string>
            )[label] || label,
          value: display(value),
        })),
    });
  } else if (c.domain === "ziwei") {
    for (const p of f.palaces || [])
      groups.push({
        label: `${p.name} · ${p.earthlyBranch}`,
        items: [
          { label: "주성", value: display(p.mainStars) || "빈 궁" },
          { label: "보조성", value: display(p.assistantStars) || "없음" },
          { label: "사화", value: display(p.transformations) || "없음" },
        ],
      });
  } else if (c.domain === "sukuyo") {
    if(Array.isArray(f.partnerCandidates))groups.push({label:'상대의 본명숙 후보 · 출생시간 미상',items:f.partnerCandidates.map((p:{name:string;index:number})=>({label:p.name,value:`27숙 중 ${p.index+1}번째 · 시간 표본의 후보`}))});
    for (const [key, label] of [
      ["personA", "나의 본명숙"],
      ["personB", "상대의 본명숙"],
    ])
      if (f[key])
        groups.push({
          label,
          items: [
            {
              label: "본명숙",
              value: display(
                f[key].name ||
                  f[key].nameKo ||
                  f[key].mansion?.name ||
                  f[key].index,
              ),
            },
            { label: "27숙 위치", value: display(Number(f[key].index) + 1) },
          ],
        });
    if (f.relation)
      groups.push({
        label: "두 사람의 관계",
        items: [
          { label: "관계", value: display(f.relation.relationType) },
          {
            label: "나 / 상대",
            value: `${f.relation.aRole} / ${f.relation.bRole}`,
          },
          { label: "정방향 거리", value: display(f.forwardDistance) },
        ],
      });
  } else if (c.domain === "vedic") {
    const signs = [
      "Pisces",
      "Aries",
      "Taurus",
      "Gemini",
      "Aquarius",
      "Cancer",
      "Capricorn",
      "Leo",
      "Sagittarius",
      "Scorpio",
      "Libra",
      "Virgo",
    ];
    const ko: Record<string, string> = {
      Aries: "양자리",
      Taurus: "황소자리",
      Gemini: "쌍둥이자리",
      Cancer: "게자리",
      Leo: "사자자리",
      Virgo: "처녀자리",
      Libra: "천칭자리",
      Scorpio: "전갈자리",
      Sagittarius: "사수자리",
      Capricorn: "염소자리",
      Aquarius: "물병자리",
      Pisces: "물고기자리",
    };
    for (const sign of signs)
      groups.push({
        label: ko[sign] + (f.lagna?.sign === sign ? " · 라그나" : ""),
        items: [
          {
            label: "행성 · 하우스",
            value:
              (f.planets || [])
                .filter((p: any) => p.sign === sign)
                .map((p: any) => `${p.nameKo || p.name} ${p.house}H`)
                .join(" · ") || "—",
          },
        ],
      });
    groups.push({
      label: "달의 자리",
      items: [
        { label: "낙샤트라", value: NAKSHATRA_ATTRIBUTES.find((row: any) => row.nameEn === f.moon?.nakshatra)?.nameKo || display(f.moon?.nakshatra) },
        { label: "파다", value: display(f.moon?.pada) },
      ],
    });
  } else
    groups.push({
      label: "계산 차트",
      items: [
        ...(Array.isArray(f.planets) ? f.planets.map((p: any) => [p.name, p]) : Object.entries(f.planets || {}))
          .map(([name, p]: [string, any]) => ({ label: PLANET_KO[name] || p?.nameKo || name, value: place(p) })),
        ...(f.ascendant ? [{ label: "상승점", value: place(f.ascendant) }] : []),
      ],
    });
  if (source === "local" && ["vedic", "sukuyo", "astrology"].includes(c.domain))
    source = f.personA?.rule ? "음력 월숙표 27숙" : c.engineFacts?.options?.providerVersion || "Swiss Ephemeris · 기존 서비스의 천문 계산";
  // The engine's own marker is never a sentence for the buyer.
  if (source === "local") source = c.domain === "tarot" ? "네가 뽑은 카드 그대로" : "출생 정보로 계산한 명반";
  return {
    domain: c.domain,
    title: titles[c.domain],
    groups,
    limitations: c.limitations,
    source,
    ...(c.domain==='saju'&&f.tombAnalysis?{sajuTombs:storedSajuTombs(f.tombAnalysis)}:{}),
  };
}
