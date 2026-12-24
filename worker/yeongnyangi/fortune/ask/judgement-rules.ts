import type {AskCategory} from './contracts';

// 욕망·고민 규칙표(2026-12-03). ask 카테고리(question-intent.js 16개)마다 명리 판단 패킷(saju/judgement.ts)의 어느 부분을
// 주 근거로 읽고, 어떤 형태로 답하며, 무엇을 말하면 안 되는지를 정한다. permitted 근거 집합(tagsForEvidence)은 바꾸지 않는다.
type Palace='년주'|'월주'|'일주'|'시주';
export type JudgementRule={
 subIntents:string[];
 primary:string[];          // 주 근거: 십성군·패턴 이름
 palaces:Palace[];          // 먼저 읽는 궁위
 secondary:string;          // 보조 근거(합충·운)
 otherSystems:string;       // 다른 체계에서 볼 곳
 answerShape:string;        // 답의 형태
 forbidden:string;          // 금지 형태
 timing:string;             // 시기 근거
};
const R=(subIntents:string[],primary:string[],palaces:Palace[],secondary:string,otherSystems:string,answerShape:string,forbidden:string,timing:string):JudgementRule=>
 ({subIntents,primary,palaces,secondary,otherSystems,answerShape,forbidden,timing});

export const JUDGEMENT_RULES:Record<AskCategory,JudgementRule>={
 self:R(['기질','반복 패턴','강점 활용'],['비겁','인성','식상','인성과다','비겁과다','상관패인'],['일주','월주'],'원국 합충이 걸린 궁위','자미 명궁·점성 상승궁','이해형: 강점→그림자→조절법','성격을 좋고 나쁨으로 단정','올해 세운이 건드리는 궁위만'),
 love:R(['새 인연','썸 진전','연애 유지'],['재성','관성','관살혼잡','재생관'],['일주'],'일지(배우자 자리) 합충·세운 합','점성 금성·7하우스, 자미 부처궁','결정·행동형: 다가갈 때와 멈출 때','상대 속마음 단정, 특정 날짜 고백 성공 예언, 폭력·협박·스토킹이 있는 관계를 참고 이어 가라는 권유(안전 확보가 먼저), 상대 계정·휴대폰을 몰래 열어 보라는 권유','세운·월운이 일지와 합·충하는 시기'),
 reunion:R(['재회 가능성','연락 시점','미련 정리'],['재성','관성','상관견관'],['일주'],'일지 합충 반복, 원진·해','점성 금성 역행·자미 부처궁','결정형: 다시 연락할 조건과 내려놓을 조건','상대가 돌아온다는 확정, 폭력·협박·스토킹이 있던 관계에 다시 연락하라는 권유(안전 확보가 먼저), 상대 계정·휴대폰을 몰래 열어 보라는 권유','일지를 다시 합하는 세운·월운'),
 marriage:R(['결혼 시기','배우자상','결혼 유지'],['재성','관성','재생관','관살혼잡'],['일주','월주'],'일지 합충·대운 교체','점성 7하우스·자미 부처궁','시기·결정형: 준비 조건과 시기 후보 범위','결혼 연도 확정, 이혼 예언','대운 교체기와 일지 합 세운'),
 compatibility:R(['궁합','갈등 원인','맞춰 갈 점'],['재성','관성','비겁'],['일주'],'두 명식 일지·일간 합충(compatibility)','점성 시나스트리·숙요 관계','이해형: 맞는 점·부딪히는 점·조율법','좋은/나쁜 궁합 판정만 내리기','두 사람 세운이 일지를 건드리는 해'),
 career:R(['적성','승진','조직 적응'],['관성','인성','식상','관인상생','재생관','식신제살','상관견관'],['월주','시주'],'월지 합충·대운 관성/인성','자미 관록궁·점성 10하우스','결정·행동형: 맞는 역할과 피할 환경','합격·승진 확정','관성·인성이 오는 대운·세운'),
 job_change:R(['이직 시기','퇴사 판단','새 직장 적응'],['관성','식상','상관견관','식상생재'],['월주'],'월지 충·역마 성격의 이동 신호(movementSignals)','자미 천이궁·점성 10하우스 트랜짓','결정·시기형: 옮길 조건과 남을 조건, 시기 후보','특정 회사 합격 예언','월지를 충·합하는 세운·월운'),
 business:R(['창업','확장','동업'],['식상','재성','식상생재','군겁쟁재','재다신약'],['월주','시주'],'재성 세운·비겁 운의 몫 다툼','자미 재백궁·점성 2·10하우스','결정형: 시작 조건·규모 상한·멈출 신호','수익 보장, 투자 종목 추천','재성·식상이 오는 대운·세운'),
 money:R(['수입','지출','저축','재테크'],['재성','식상생재','재다신약','군겁쟁재'],['월주','일주'],'재성 세운·비겁 운','자미 재백궁·점성 2하우스','행동형: 돈을 모으는 습관과 새는 지점','수익률·종목·대박 예언, 부동산 시세·계약 결과 단정(계약 조건과 시세는 공인중개사 등 전문가 확인이 먼저)','재성 세운과 비겁 운의 겹침'),
 study:R(['시험','진학','자격증'],['인성','관성','관인상생','상관패인','편인도식'],['월주','년주'],'인성 운·편인이 식신을 누르는 시기','자미 문창·점성 9하우스','행동형: 공부 방식과 집중 구간','합격 확정, 자녀·수험생을 깎아내리거나 남과 비교하는 표현','인성·관성이 오는 세운'),
 health:R(['체력','스트레스','회복'],['살인상생','식신제살','재다신약'],['일주'],'오행 과다·결핍(healthBasis), 충이 걸린 궁위','점성 6하우스·베다 6하우스','행동형: 생활 리듬과 쉼','진단·질병 예언·치료 지시','충·형이 겹치는 세운'),
 relationships:R(['동료','친구','갈등'],['비겁','관성','상관견관','군겁쟁재'],['월주','년주'],'월주 합충·원진·해','자미 노복궁·점성 11하우스','이해·행동형: 거리 두기와 말하는 법','특정 인물 악인 단정','비겁·관성 세운'),
 family:R(['부모','형제','자녀'],['인성','비겁','식상'],['년주','월주','시주'],'년·월·시주 합충','자미 부모·형제·자녀궁','이해형: 역할과 경계','가족 사망·이별 예언, 자녀를 깎아내리거나 남과 비교하는 표현','년·월·시주를 건드리는 세운'),
 move:R(['이사','이동','해외'],['식상','재성'],['월주','일주'],'충·역마 성격 이동 신호(movementSignals)','자미 천이궁·점성 4·9하우스','시기·결정형: 옮길 시기 후보와 준비 조건','특정 주소·날짜 확정, 부동산 시세·계약 결과 단정(계약 조건과 시세는 공인중개사 등 전문가 확인이 먼저)','충이 걸리는 세운·월운'),
 timing:R(['언제','올해 흐름','타이밍'],['관성','재성','인성'],['월주','일주'],'luckJudgement verdict·luckOverlap','점성 트랜짓·베다 다샤','시기형: 후보 구간과 그 근거, 확인할 신호','날짜 하나 확정','세운·월운 판정과 대운 배경'),
 other:R(['기타'],['비겁','식상','재성','관성','인성'],['일주','월주'],'원국 합충','질문에 맞는 체계','이해형: 근거→장면→판단→행동','근거 없는 단정','올해 세운'),
};

type Row=Record<string,any>;
/**
 * The slice of a judgement packet that answers one category first. Order only — the full packet stays available, so a
 * chapter can still cite anything it was permitted.
 */
export function judgementFocus(judgement:Row|null|undefined,category:AskCategory){
 if(!judgement)return null;
 const rule=JUDGEMENT_RULES[category]||JUDGEMENT_RULES.other;
 const named=(name:string)=>rule.primary.includes(name);
 const patterns=(judgement.patterns||[]).filter((p:Row)=>p.concerns?.includes(category)||named(p.name))
  .sort((a:Row,b:Row)=>Number(b.grade==='성립')-Number(a.grade==='성립'));
 const palaces=(judgement.palaces||[]).filter((p:Row)=>rule.palaces.includes(p.palace));
 const interactions=(judgement.interactions||[]).filter((i:Row)=>i.palaces?.some((p:Palace)=>rule.palaces.includes(p)));
 return {category,answerShape:rule.answerShape,forbidden:rule.forbidden,timing:rule.timing,
  patterns:patterns.map((p:Row)=>p.id),palaces:palaces.map((p:Row)=>p.id),interactions:interactions.map((i:Row)=>i.id)};
}
