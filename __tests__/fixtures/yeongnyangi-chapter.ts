import {type ChapterRequest,type FortuneChapterProvider,validateChapter} from '../../worker/yeongnyangi/providers/chapter';
import {FortuneError} from '../../worker/yeongnyangi/fortune/shared/contracts';
import {type ChapterBody} from '../../worker/yeongnyangi/fortune/book-contracts';
import {selectChapterFacts} from '../../worker/yeongnyangi/fortune/chapter-facts';
import {READING_VERSION,hasReadingSections} from '../../worker/yeongnyangi/fortune/reading-policy';
export class MockChapterProvider implements FortuneChapterProvider {
  readonly receipt = { provider: "mock", model: "chapter-fixture-v2" };
  constructor(private failAt?: string) {}
  async generateChapter(input: ChapterRequest): Promise<ChapterBody> {
    const c = input.chapter;
    if (this.failAt === c.id) throw new FortuneError("MOCK_CHAPTER_FAILURE");
    const facts = Object.values(input.analysis.contexts).filter(c=>!input.chapter.systems||input.chapter.systems.includes(c.domain)).flatMap(
      (c) => selectChapterFacts(c,input.chapter,input.analysis.topicId),
    );
    if(hasReadingSections(c.version))return mockReadingV5(input,facts.map(f=>f.id));
    if(c.version===READING_VERSION)return mockReading(input,facts.map(f=>f.id));
    const f = facts[c.ordinal % facts.length];
    return validateChapter(
      {
        summary: `${c.title}: 내 선택의 기준을 한 가지씩 확인해 보는 장입니다.`,
        analysis: [
          `이 문장은 ${c.title} 화면과 저장 흐름을 확인하는 모의 해설입니다. 실제 개인 해석이 아닙니다.`,
          `계산 근거 ${f.label}를 연결했습니다. 실제 해설은 제공된 사실과 제약을 함께 설명하도록 구성되어 있습니다.`,
        ],
        example: `${c.title}을 살펴볼 때는 최근 한 달의 경험 중 이 주제와 관련한 장면을 적어 보세요.`,
        advice: `오늘은 '${c.title}'에 관해 바꿀 수 있는 행동 하나만 정해 보세요.`,
        highlights: [`${c.title}의 관찰과 행동을 구분하기`],
        sources: [f.id],
        persona: `${c.title}, 결론보다 네 선택을 먼저 보자냥.`,
        topics: [c.title],
      },
      input,
    );
  }
}
// Long fixtures exercise pagination/length contracts only; they are not personal readings.
function mockReading(input:ChapterRequest,sources:string[]):ChapterBody {
 const c=input.chapter;
 const scenes=['새 일을 시작하기 전 기준을 적는 순간','예상과 다른 말을 듣고 답을 고르는 순간','작은 지출이 겹쳐 우선순위를 살피는 순간','가까운 사람과 서로의 기대를 확인하는 순간','혼자 쉬는 시간과 함께하는 시간을 나누는 순간','익숙한 방식 대신 다른 순서를 시도하는 순간','좋아하는 일과 잘하는 일을 구별하는 순간','결정을 미루는 이유를 돌아보는 순간','도움을 요청할 범위를 정하는 순간','작은 성과를 다음 계획에 반영하는 순간','부담이 커지기 전에 속도를 낮추는 순간','다른 해석도 가능하다는 점을 확인하는 순간'];
 const situations=['빈 공책 앞에서 좋아하는 것과 피하고 싶은 것을 각각 적어 보는 장면','처음 만나는 모임에서 말하기 전 주변 분위기를 살피는 장면','쉬는 날 약속을 잡을지 혼자 시간을 보낼지 생각하는 장면','낯선 도구를 배우면서 쉽게 익히는 부분을 발견하는 장면','여러 부탁이 한꺼번에 들어왔을 때 순서를 나누는 장면','호감을 표현하려다가 어떤 말이 편안할지 고르는 장면','친구와 함께 여행 일정을 정하면서 서로의 기대를 듣는 장면','약속한 연락 시간이 달라 오해를 풀 방법을 찾는 장면','생활 습관이 다른 두 사람이 공동 규칙을 적는 장면','혼자 끝내기 어려운 일에 필요한 도움을 구하는 장면','업무 목록에서 잘하는 역할을 골라 담당하는 장면','조용한 공간과 활기찬 공간 중 집중할 곳을 고르는 장면','스스로 만든 결과물을 다른 사람에게 설명하는 장면','한 달 기록에서 충동적으로 쓴 항목을 되돌아보는 장면','새로운 제안을 받고 현재 계획과 비교하는 장면','일을 마친 뒤 휴식 시간을 따로 확보하는 장면','방을 정리하면서 계속 가지고 있을 물건을 고르는 장면','부족하게 느끼던 조건을 어떤 지원으로 보완할지 적는 장면','여러 방향에서 받은 의견을 종이에 펼쳐 놓는 장면','큰 그림과 작은 단서를 나란히 비교하는 장면','서로 다른 욕구가 생긴 이유를 차분히 확인하는 장면','지금 맡은 책임과 다음 단계의 준비를 구분하는 장면','변화가 다가오기 전 미리 정리할 일을 찾아보는 장면','달력에 예정된 일과 아직 확정되지 않은 일을 표시하는 장면','짧은 질문 한 줄에서 정말 알고 싶은 부분을 찾는 장면','두 가지 경로의 장점과 부담을 나란히 적어 보는 장면','일치하는 설명과 서로 다른 설명을 구별하는 장면','오늘 할 일 한 가지와 나중에 점검할 질문을 정하는 장면'];
 const situation=situations[c.ordinal%situations.length];
 const blocks=(c.requiredSections||['해석','선택']).map(title=>({title,paragraphs:[] as string[]}));
 const target=c.targetChars?.[0]||1000;
 let size=0,j=0;
 while(size<target){
  const scene=scenes[(c.ordinal*3+j)%scenes.length];
  const section=blocks[j%blocks.length];
  const text=`${c.title}의 ${section.title}을 확인하는 모의 해설입니다. ${scene}을 가정하되, 실제 사용자의 경험으로 판정하지 않습니다. ${section.title}의 검증 사례 ${j+1}에서 다룰 질문은 '${c.title}에서 어떤 선택 기준을 확인할 수 있는가'입니다. ${situation}을 중심으로 검증 장면 ${c.ordinal+1}-${j+1}에서는 관찰한 사실과 아직 확인하지 않은 추측을 따로 적습니다. ${scene}의 선택도 환경과 상대의 의사에 따라 달라질 수 있으므로 ${section.title}의 결론을 모든 상황에 적용하지 않습니다. ${situation}과 ${scene}에 떠오르는 선택을 두 개 적고, ${section.title}에 필요한 정보가 무엇인지 비교하는 연습을 합니다. ${scene}을 다룬 이 문단은 문장 품질이나 운세 적중을 입증하는 결과가 아니라, '${c.title}'에서 ${section.title}의 분량과 저장·독서 화면을 검사하기 위한 자료입니다.`;
  const sentences=text.split(/(?<=[.!?])\s+/);for(let k=0;k<sentences.length;k+=2)section.paragraphs.push(sentences.slice(k,k+2).join(' '));size+=text.length;j++;
 }
 for(const section of blocks)if(!section.paragraphs.length)section.paragraphs.push(`${c.title}에서 ${section.title}을 확인합니다. ${section.title} 구간은 ${situation}을 다루는 모의 검증 자료이며, 근거를 실제 개인의 경험으로 바꾸지 않습니다.`);
 const value:ChapterBody={summary:`${c.title} · 모의 상담 구성 확인`,analysis:[],blocks,example:`${c.title}의 사례: ${scenes[c.ordinal%scenes.length]}에 무엇을 확인할지 적어 보는 가상 연습입니다.`,advice:`${c.title}의 실행: 판단에 필요한 정보와 확인할 질문을 나누고, 이번 장의 선택 기준을 한 문장으로 기록합니다.`,highlights:[c.title],sources:sources.slice(0,2),persona:'이 화면은 모의 상담이야. 실제 해석과는 구분해서 살펴봐.',topics:[c.title]};
 return validateChapter(value,input);
}

// Deterministic structural fixture. Deliberately not evidence of live prose quality.
export function mockReadingV5(input:ChapterRequest,sources:string[]):ChapterBody {
 const c=input.chapter;
 sources=[...new Set([...sources.slice(0,2),...new Map(sources.map(id=>[id.split('.')[0],id])).values()])];
 let seed=Array.from(c.id+c.title).reduce((n,v)=>(Math.imul(n,31)+v.charCodeAt(0))>>>0,17);
 const words=['대화','관찰','기대','선택','휴식','배움','속도','표현','책임','환경','질문','여유','균형','기록','변화','관계','역할','집중','경험','일상','계획','기준','마음','시간','거리','기회','이유','행동','공간','방향'];
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return words[seed>>>16&31]||'점검';};
 const blocks=c.sections!.map(section=>{
  const paragraphs:string[]=[];
  let length=0;
  while(length<section.targetChars[0]){
   const text=(paragraphs.length?'':`${section.title}의 분량 검증용 모의 자료입니다. `)+Array.from({length:15},()=>`${next()}와 ${next()}를 살펴보고 ${next()}의 조건을 기록합니다.`).join(' ');
   paragraphs.push(text);length+=Array.from(text).length;
  }
  return {id:section.id,title:section.title,paragraphs,sources};
 });
 const assigned=(input.analysis.consultation?.questions||[]).filter(q=>q.chapterId===c.id);
 // Drawn after the blocks, so their prose is unchanged. A fixed suffix made parallel titles
 // ("첫 번째/다른 선택의 가능성과 부담") restate each other under CHAPTER_SUMMARY_REPEATED.
 const summary=`${c.title} · ${next()}와 ${next()} 점검`;
 return validateChapter({...(assigned.length?{questionAnswers:assigned.map(q=>({questionId:q.id,answer:'이 답변은 관계 상담 연결을 확인하기 위한 모의 문장입니다. 실제 해석이나 상대의 마음을 뜻하지 않습니다.',reason:'저장된 양쪽 계산 근거를 전달하는 구조를 확인합니다.',timing:'실제 시기 해석이 아닌 검증 자료입니다.',action:'상대의 의사와 경계를 존중하며 대화로 확인하세요.'}))}:{}),summary,analysis:[],blocks,example:'',advice:'',highlights:[c.title],sources,persona:'검증용 이야기야. 실제 상담 결과와는 구분해서 살펴봐.',topics:[c.title],...(c.practiceVersion?{practice:mockPractice(input)}:{})},input);
}
// 2.1b practice plan (practice-plan.ts) for the marked closing chapter only. Structural fixture, not a reading.
export function mockPractice(input:ChapterRequest){
 const cards=Object.keys(input.analysis.contexts).every(domain=>domain==='tarot');
 const actionPlan=[{period:'이번 주',action:'이번 장에서 고른 행동 하나를 하루 10분씩 해 보기',why:'작은 반복이 판단 기준을 몸에 익게 해 줘.'},
  {period:'이번 달',action:'한 주에 한 번 해 본 일과 달라진 점을 한 줄로 적기',why:'기록이 쌓이면 다음 선택을 감이 아니라 근거로 고를 수 있어.'},
  {period:'석 달 안',action:'가장 효과가 컸던 행동 하나를 생활 규칙으로 정하기',why:'효과가 확인된 행동만 남기면 부담 없이 오래 이어 가.'}];
 return cards?{actionPlan}:{strengths:[{label:'꾸준히 지키는 힘',score:78,note:'이 상담의 근거에서 가장 또렷하게 드러난 강점이야.'},{label:'관찰하는 눈',score:71}],
  improvements:[{label:'속도 조절',score:42,help:'일을 맡기 전에 마감과 범위를 한 줄로 먼저 적어 봐.'},{label:'도움 청하기',score:38,help:'한 주에 한 번은 혼자 끌어안은 일 하나를 나눠 맡겨 봐.'}],actionPlan};
}
