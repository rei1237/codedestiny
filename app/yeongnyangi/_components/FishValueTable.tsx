import {won} from '@/worker/yeongnyangi/support-knowledge';
import {fishRows} from '../_lib/fish-value-rows';
import styles from './fish-value-table.module.css';

// 2026-12-06 사용자 결정: 영냥이는 세부 고민을 골라 필요한 깊이만큼만 값을 내는 상담이다.
// 가성비는 사실(시작 가격·챕터 수·추가 질문)로만 보여 준다. 다른 서비스와 비교하거나 "최저가"를 쓰지 않는다.
// 🔴 숫자는 fishRows(결제 카탈로그·EXPANDED_CHAPTERS·질문 정책)에서만 읽는다. 여기에 값을 적지 않는다.
const SYSTEM_LABELS:Record<number,string>={1:'한 체계',2:'두 체계',6:'여섯 체계'};
const systemLabel=(count:number)=>SYSTEM_LABELS[count]??`${count}개 체계`;

export default function FishValueTable(){
 return <section className={styles.value} aria-labelledby="yn-value-title">
  <h2 id="yn-value-title">필요한 깊이만큼만 골라요</h2>
  <p>{won(fishRows[0].price)}부터 시작해요. 생선 등급마다 가격, 챕터 수, 추가 질문 횟수가 정해져 있어요.</p>
  <div className={styles.scroll}>
   <table>
    <caption className={styles.caption}>영냥이 생선 등급별 가격, 챕터 수, 추가 질문</caption>
    <thead><tr><th scope="col">등급</th><th scope="col">가격</th><th scope="col">챕터</th><th scope="col">추가 질문</th></tr></thead>
    <tbody>{fishRows.map(row=><tr key={row.tier}>
     <th scope="row">{row.name}<small>{systemLabel(row.systems)}</small></th>
     <td>{won(row.price)}</td>
     <td>{row.chapters}챕터</td>
     <td>{row.followups?`${row.followups}회`:'없음'}</td>
    </tr>)}</tbody>
   </table>
  </div>
  <p className={styles.note}>챕터 수는 새 한국어 질문 상담 기준이며 상담 종류와 기존 구매에 따라 달라질 수 있어요. 추가 질문은 저장된 상담 근거로 답할 수 있는 범위에서 이용해요.</p>
 </section>;
}
