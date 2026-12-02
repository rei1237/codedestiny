// A period's stored stem ten-god is a theme, not a verdict about the whole year.
const notes:Record<string,[string,string]>={
 비견:['내 방식으로 일의 순서를 정하기','함께 결정할 일까지 혼자 맡을 때'],
 겁재:['동료와 자원을 모아 큰일을 나누기','비용과 역할을 정하기 전에 일을 벌일 때'],
 식신:['익숙한 기술을 꾸준한 결과물로 만들기','돌보는 일까지 늘어 쉴 시간이 줄 때'],
 상관:['불편했던 절차에 개선안을 내기','제안의 뜻보다 말투가 먼저 전달될 때'],
 편재:['새 거래처나 수입 경로를 작게 시험하기','관리할 수 있는 범위보다 약속이 늘 때'],
 정재:['정기 수입과 생활비의 균형을 잡기','작은 지출까지 혼자 책임지려 할 때'],
 편관:['급한 과제에서 우선순위를 정하기','권한 없이 책임만 더 맡을 때'],
 정관:['맡은 역할과 평가 기준을 분명히 하기','정해진 기준을 지키느라 부탁을 거절하기 어려울 때'],
 편인:['익숙한 문제를 다른 관점에서 살피기','자료를 더 찾느라 결정을 미룰 때'],
 정인:['필요한 도움을 청하고 차분히 배우기','준비에 시간을 쓰다 첫 시도를 늦출 때'],
};

type Contact={type?:string;label?:string;pillarLabels?:string[]};
export function sajuPeriodNotes(row: { stemTenGod?:string; pillar?:string; natalInteractions?:Record<string,Contact[]> }) {
 const god=row.stemTenGod;
 if (!god || !Object.hasOwn(notes,god) || !row.pillar) return [];
 const [ease,burden]=notes[god];
 const contacts=Object.values(row.natalInteractions ?? {}).filter(Array.isArray).flat();
 const placement=contacts.find(hit=>hit?.label && hit.pillarLabels?.length===2);
 const detail=placement ? ` 이 시기의 ${placement.pillarLabels!.join('·')} 사이에는 ${placement.label} 관계도 있어요.` : '';
 return [{label:'수월한 일',value:ease},{label:'부담이 될 때',value:burden},
   {label:'해석 근거',value:`${row.pillar}의 천간과 일간의 관계가 ${god}으로 읽혀요.${detail}`}];
}
