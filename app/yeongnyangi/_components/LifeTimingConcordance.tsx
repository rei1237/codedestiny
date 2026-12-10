import styles from './reading-visuals.module.css';

// 영냥이 모둠·오마카세 정확도 장(accuracyVersion)의 시기 교차표. 서버가 구매 스냅숏으로 읽을 때 다시 계산해 내려준다
// (worker/yeongnyangi/fortune/life-accuracy.ts lifeAccuracyByChapter). 행·체계명은 한국어 엔진 값이라 한국어 책에서만 그린다.
export type LifeTimingRow={system:string;kind:string;label:string;start?:string|null;end?:string|null;startAge?:number;endAge?:number;precision?:string;approximate?:string;relation?:string};
export type LifeAccuracyView={status?:Record<string,string>;timingRows?:LifeTimingRow[];transitionConcordance?:{years?:{year:number;systems:{system:string;label:string;approximate?:string}[]}[]};note?:string};

const NO_CALCULATION='해당 계산 없음';
const yearOf=(value?:string|null)=>value&&/^\d{4}/.test(value)?Number(value.slice(0,4)):undefined;

function range(row:LifeTimingRow){
 if(row.precision==='age')return row.startAge!=null&&row.endAge!=null?`${row.startAge}~${row.endAge}세`:'기간 자료 없음';
 if(!row.start)return '기간 자료 없음';
 return !row.end||row.start===row.end?row.start:`${row.start} – ${row.end}`;
}

// 이름 끝의 괄호 설명(예: "(만 27세, 대운수 8)")은 둘째 줄로 내린다 — 390px 에서 괄호 한가운데가 끊기지 않게.
const splitLabel=(label:string):[string,string?]=>{const m=/^(.+?)\s*(\([^()]*\))$/.exec(label);return m?[m[1],m[2]]:[label];};
function RowLabel({label}:{label:string}){const [main,sub]=splitLabel(label);return <><span>{main}</span>{sub&&<small className={styles.concordSub}>{sub}</small>}</>;}

/** 저장된 장 가운데 처음 나오는 서로 다른 표만 둔다(교차 장 여섯 개가 같은 표를 되풀이하지 않게). */
export function concordancePlacement(manifest:{id:string}[],saved:number,views:Record<string,LifeAccuracyView>|undefined,locale?:string){
 const out=new Map<number,LifeAccuracyView>();
 if(!views||(locale&&locale!=='ko'))return out;
 const seen=new Set<string>();
 manifest.slice(0,saved).forEach((chapter,index)=>{
  const view=views[chapter.id];
  if(!view||!(view.timingRows?.length||view.transitionConcordance))return;
  const key=JSON.stringify(view);
  if(seen.has(key))return;
  seen.add(key);out.set(index,view);
 });
 return out;
}

export default function LifeTimingConcordance({view,id}:{view:LifeAccuracyView;id:string}){
 const rows=view.timingRows||[],years=view.transitionConcordance?.years||[];
 const shared=new Set(years.map(y=>y.year));
 const systems=[...new Set(rows.map(r=>r.system))];
 const missing=Object.entries(view.status||{}).filter(([,value])=>value.startsWith(NO_CALCULATION));
 const titleId=`life-concordance-${id}`;
 return <section className={styles.panel} aria-labelledby={titleId} data-life-concordance>
  <h3 id={titleId} className={styles.panelTitle}>체계별 시기 맞춰 보기</h3>
  <p className={styles.caption}>구매 당시 저장된 계산 기간을 체계마다 나란히 놓았어. 표에 없는 시기는 말하지 않아.</p>
  {view.transitionConcordance&&<div className={styles.concordYears} data-concord-years>
   <h4>여러 체계의 큰 주기가 함께 바뀌는 해</h4>
   {years.length?<ol>{years.map(y=><li key={y.year}><strong>{y.year}년</strong>
    <span>{y.systems.map(s=>`${s.system} ${s.label}${s.approximate?` ${s.approximate}`:''}`).join(' · ')}</span></li>)}</ol>
    :<p>큰 주기가 바뀌는 해는 체계마다 달라. 한 해로 모이지 않아.</p>}
  </div>}
  {systems.length>0&&<ul className={styles.concordList}>{systems.map(system=><li key={system} className={styles.concordSystem}>
   <strong>{system}</strong>
   <ol>{rows.filter(r=>r.system===system).map((r,i)=>{
    const concord=shared.has(yearOf(r.start) ?? NaN);
    return <li key={`${r.kind}-${r.label}-${i}`} data-relation={r.relation||undefined} data-concord={concord||undefined}>
     <span className={styles.concordLabel}>{r.relation==='current'&&<em className={styles.nowBadge}>지금</em>}{r.relation==='next'&&<em className={styles.concordNext}>다음</em>}<RowLabel label={r.label}/></span>
     <span className={styles.concordRange}>{range(r)}{r.approximate?` ${r.approximate}`:''}</span>
    </li>;})}</ol>
  </li>)}</ul>}
  {view.note&&<p className={styles.caption}>{view.note}</p>}
  {missing.length>0&&<p className={styles.concordMissing}><b>{NO_CALCULATION}</b> {missing.map(([system])=><span key={system} className={styles.concordMissingChip}>– {system}</span>)}</p>}
 </section>;
}
