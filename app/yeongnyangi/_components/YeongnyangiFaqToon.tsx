import ReadingComic from '@/app/components/webtoon/ReadingComic';
import styles from './yeongnyangi-faq-toon.module.css';

// 영냥이가 설명해 주는 웹툰풍 FAQ. 질문·답변 문구는 호출부가 YEONGNYANGI_FAQS 에서 넘긴다(FAQPage JSON-LD 와 같은 원본).
export default function YeongnyangiFaqToon({items}:{items:ReadonlyArray<{question:string;answer:string}>}){
 return <div className={styles.toon}><ReadingComic id="faq" />{items.map((item,index)=><details key={item.question} className={styles.cut} open={index===0}>
  <summary><span className={styles.ask}>{item.question}</span></summary>
  <p className={styles.bubble}><span className={styles.who}>영냥이</span>{item.answer}</p>
 </details>)}</div>;
}
