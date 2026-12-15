export type HeukwolChapter={key:string;title:string;warning:string;interpretation:string;strategy:string;checkpoints?:string[];content:string;totalChars:number;evidenceIds:string[]};
type Mark={type:string;star:string;palaces:string[];start?:string;end?:string};
export type HeukwolMonth={month:number;start:string;end:string;saju:{id:string;start:string;end:string;pillar:string;tenGod:string;tensions:{label:string}[];supports:{label:string}[]}[];ziwei:{id:string;start:string;end:string;lunarMonth:number;leap:boolean;marks:Mark[]}[];domains:{id:string;title:string;sajuPriority:number;ziweiCautions:Mark[];ziweiSupports:Mark[];action:string;sign:string;change:string}[]};
export type HeukwolReport={title:string;year:number;reportId:string;generatedAt:string;question:string;totalChars:number;chapters:HeukwolChapter[];analysis:{months:HeukwolMonth[];limitation:string;method:string;uncertainty:string[]};remedyCases?:unknown};
export type HeukwolState={ok:boolean;id:string;status:'generating'|'completed'|'failed';completedChapters:number;totalChapters:number;year:number;report?:HeukwolReport;partialChapters?:HeukwolV3Chapter[];message?:string;code?:string;refundStatus?:'refunded'|'pending'|'manual_review';retry?:{available:boolean;refundAt:string;sessionId:string}};

// 3판(deliveryPlanVersion 3, analysis.version 'heukwol-v3') 저장본. 2판 필드 위에 장면·네오 작전표·결정적 근거 블록이 더해진다.
export type HeukwolStrategyPlan={doNow:string;avoid:string;stopSignal:string;goSignal:string};
export type HeukwolV3Chapter=HeukwolChapter&{no?:number;part?:string;scene?:string;strategyPlan?:HeukwolStrategyPlan;questionLink?:string;fallback?:boolean;
 /** 4판 실천표(약점과 처방·1년 작전표). lib/consultation/action-plan.mjs 의 ActionPlanData 모양. */
 practice?:{actionPlan:{period:string;action:string;why?:string}[]}};
export type HeukwolV3Grade={level:number;grade:string};
export type HeukwolV3DomainCell={id:string;title:string;saju:HeukwolV3Grade;ziwei:HeukwolV3Grade&{reasons?:string[]};crossAlert:boolean};
export type HeukwolV3Segment={id:string;label:string;start:string;end:string};
export type HeukwolV3Month={month:number;start:string;end:string;
 sajuSegments:(HeukwolV3Segment&{pillar:string;tenGod:string;verdictCaution?:boolean})[];
 ziweiSegments:(HeukwolV3Segment&{huaJi?:{star:string;palaceName:string}|null;supports?:{type:string;star:string;palaceName:string}[]})[];
 domains:HeukwolV3DomainCell[];
 mainAlerts:{id:string;domain:string;domainTitle:string;systemLabel:string;level:number;grade:string;crossAlert:boolean;period:{start:string;end:string}}[];
 breather?:{start:string;end:string;sajuGrade:string;ziweiGrade:string;overlapsAlert?:boolean}|null};
export type HeukwolV3Relation={label:string};
export type HeukwolV3Analysis={version?:string;year?:number;limitation:string;method:string;uncertainty?:string[];unavailable?:{block:string;reason?:string}[];
 sajuDaeun?:{current?:{pillar:string;startYear:number;endYear:number;stemTenGod?:string;branchTenGod?:string;relations?:HeukwolV3Relation[];judgement?:{verdict?:string;headline?:string}}|null;next?:{pillar:string;startYear:number;stemTenGod?:string}|null;natalRelations?:HeukwolV3Relation[]}|null;
 ziweiDecade?:{current?:{palaceName:string;years:[number,number];mainStars?:string[]}|null;next?:{palaceName:string;startYear:number;mainStars?:string[]}|null}|null;
 riskScan10?:{fromYear:number;toYear:number;years:{year:number;age?:number;daeunPillar?:string;decadePalace?:string;crossAlertCount:number;domains:HeukwolV3DomainCell[]}[];
  top3:{rank:number;year:number;peakGrade:string;crossAlertCount:number;crossAlertDomains:string[];alertDomains:string[]}[]}|null;
 monthsV3?:HeukwolV3Month[]};
export type HeukwolV3Report=Omit<HeukwolReport,'chapters'|'analysis'>&{deliveryPlanVersion?:number;questionDomain?:string;chapters:HeukwolV3Chapter[];analysis:HeukwolV3Analysis&{months?:unknown}};
