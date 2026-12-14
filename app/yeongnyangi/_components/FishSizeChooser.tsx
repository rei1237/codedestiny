import {won} from '@/worker/yeongnyangi/support-knowledge';
import {LIFE_TIER_SCOPES} from '@/worker/yeongnyangi/fortune/life-consultation-contract';
import {CURRENT_PASS_PLANS} from '@/lib/payment/pass-policy.js';
import {passFishCoverage} from '@/lib/payment/pass-fish-coverage.js';
import PassBenefits from '@/app/components/PassBenefits';
import {fishRows} from '../_lib/fish-value-rows';
import styles from './fish-size-chooser.module.css';

// 2026-12-14 D3 A안 승인(카피 덱 #15): 홈에 세 곳으로 나뉘어 있던 가격 안내(가성비 표·#yn-prices 상담 가격 목록·「상담 가격 보기」)와
// 꿀단지 이용권 섹션을 「상담 크기 고르기」 한 블록, 표 하나로 합친다. 생선이라는 단위는 여기서 처음 금액·크기와 함께 풀어 준다.
// 🔴 숫자는 fishRows(결제 카탈로그·EXPANDED_CHAPTERS·질문 정책)와 꿀단지 정책(passFishCoverage)에서만 읽는다. 여기에 값을 적지 않는다.
//    표시만 한다. 결제·가격·이용권 적용·게이트는 건드리지 않는다. 다른 서비스와 비교하거나 "최저가"를 쓰지 않는다(2026-12-06 결정).
const SYSTEM_LABELS:Record<number,string>={1:'한 체계',2:'두 체계',6:'여섯 체계'};
const systemLabel=(count:number)=>SYSTEM_LABELS[count]??`${count}개 체계`;
const PDF_TIERS=new Set(['tuna','assorted','omakase']);
const smallest=fishRows[0];
const largest=fishRows[fishRows.length-1];
const passes=Object.entries(CURRENT_PASS_PLANS).map(([tier,plan])=>{const coverage=passFishCoverage(tier);return {tier,name:plan.name,reach:coverage.fusion||coverage.fish.some(fish=>fish.usable)?coverage.reachLabel:null};});
const reaching=passes.filter(pass=>pass.reach);
const notReaching=passes.filter(pass=>!pass.reach);

export default function FishSizeChooser(){
 return <section id="yn-prices" data-yn-size="" className={styles.size} aria-labelledby="yn-prices-title">
  <h2 id="yn-prices-title">상담 크기 고르기</h2>
  <p className={styles.lead}>생선 등급이 곧 상담 크기예요.</p>
  <p>영냥이 상담은 크기를 생선 이름으로 불러요. 가장 작은 {smallest.name} 상담은 {won(smallest.price)}에 {smallest.chapters}챕터, 가장 큰 {largest.name} 상담은 {won(largest.price)}에 {largest.chapters}챕터예요. 생선이 클수록 읽는 챕터가 늘어나요.</p>
  <div className={styles.scroll}>
   <table>
    <caption className={styles.caption}>영냥이 생선 등급별 가격, 챕터 수, 추가 질문</caption>
    <thead><tr><th scope="col">생선</th><th scope="col">가격</th><th scope="col">챕터</th><th scope="col">추가 질문</th></tr></thead>
    <tbody>{fishRows.map(row=><tr key={row.tier}>
     <th scope="row"><a href={row.href}>
      <img src={'/assets/yeongnyangi/fish/reaction-'+row.tier+'.webp'} width={128} height={128} alt="" loading="lazy" decoding="async"/>
      <span><strong>{row.name}</strong><small>{systemLabel(row.systems)}{PDF_TIERS.has(row.tier)?' · PDF':''}</small></span>
     </a></th>
     <td>{won(row.price)}</td>
     <td>{row.chapters}챕터</td>
     <td>{row.followups?`${row.followups}회`:'없음'}</td>
    </tr>)}</tbody>
   </table>
  </div>
  <p className={styles.hint}>생선 이름을 누르면 그 크기의 상담 준비 화면으로 가요.</p>
  <details className={styles.more}><summary>생선별로 살펴보는 범위</summary><dl>{fishRows.map(row=><div key={row.tier}><dt>{row.name}</dt><dd>{LIFE_TIER_SCOPES[row.tier]}</dd></div>)}</dl></details>
  <p className={styles.note}>챕터 수는 새 한국어 질문 상담 기준이며 상담 종류와 기존 구매에 따라 달라질 수 있어요. 추가 질문은 저장된 상담 근거로 답할 수 있는 범위에서 이용해요. PDF는 한국어 상담을 마친 뒤 저장할 수 있어요.</p>
  <div className={styles.pass}>
   <p><strong>꿀단지 이용권이 있다면</strong> 생선 상담에도 쓸 수 있어요. 적용 여부는 로그인한 뒤 결제 전에 확인해요.</p>
   <ul>{reaching.map(pass=><li key={pass.tier}><span>{pass.name}</span>{pass.reach}</li>)}</ul>
   {notReaching.length?<p className={styles.note}>{notReaching.map(pass=>pass.name).join('·')}는 영냥이 상담에 쓸 수 없어요.</p>:null}
   <details className={styles.more}><summary>꿀단지 이용권 자세히 보기</summary><PassBenefits kind="honey" id="home-fish-pass"/></details>
  </div>
 </section>;
}
