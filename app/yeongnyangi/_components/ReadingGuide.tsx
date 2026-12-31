'use client';

import {useId, useState, type CSSProperties} from 'react';
import {ChevronRight, Search} from 'lucide-react';
import {POPULAR_SERVICES} from '@/js/core/popular-services.mjs';
import ConsultationMotion from './ConsultationMotion';
import styles from './reading-guide.module.css';

// Keep only the editorial reasons here. Titles, destinations and covers follow the shared catalog.
const topics = [
  {label:'올해 흐름', pose:'read', line:'달력을 펼쳐 봤어. 힘을 낼 달과 쉬어 갈 달을 같이 보자.', picks:[
    ['new-year-ai','한 해의 일과 돈이 어떻게 흐를지 월별로 살펴봐.'],
    ['heukwol','중요한 약속을 앞뒀다면 여유를 둘 달부터 짚어 봐.'],
    ['fusion-fortune','일과 관계가 얽혔다면 여러 풀이에서 겹치는 신호를 찾아봐.'],
  ]},
  {label:'연애·재회', pose:'tarot', line:'답장을 기다리느라 잠이 안 와? 네 마음부터 같이 읽어 보자.', picks:[
    ['fortune-tea-house','먼저 연락할지 고민된다면 연이와 마음부터 정리해 봐.'],
    ['tarot-mindscan','말과 행동이 달라 헷갈릴 땐 카드로 그 차이를 짚어 봐.'],
    ['love-secret-ai','비슷한 갈등이 반복된다면 연애할 때의 습관을 살펴봐.'],
  ]},
  {label:'일과 돈', pose:'discover', line:'흠, 일과 돈은 같이 봐야겠네. 먼저 살필 것들을 골라 봤어.', picks:[
    ['neo-operation-room','선택지가 많을 땐 네오와 당장 할 일부터 골라 봐.'],
    ['new-year-ai','이직이나 지출 계획이 있다면 일과 돈의 흐름을 함께 봐.'],
    ['fusion-fortune','진로를 정하기 어렵다면 여러 관점에서 네 강점을 비교해 봐.'],
  ]},
  {label:'나의 기질', pose:'comfort', line:'자꾸 같은 선택을 하게 돼? 그 안에 숨은 네 장점도 찾아보자.', picks:[
    ['life-book-ai','지금까지 반복된 선택을 긴 시간에 걸쳐 돌아봐.'],
    ['fusion-fortune','내가 모르는 강점이 궁금하면 여러 풀이의 공통점을 찾아봐.'],
    ['fortune-chat','딱 한 장면이 마음에 걸린다면 대화로 차근차근 풀어 봐.'],
  ]},
] as const;
const aliases: Record<string,string> = {
  'fusion-fortune':'초융합운세 종합운세 기질 진로', 'new-year-ai':'신년운세 새해 올해운세 연간운세 재물운 이직',
  heukwol:'흑월의경고 검은달 주의할달', 'neo-operation-room':'네오의팩폭전략실 이직 직장 취업',
  'fortune-tea-house':'연이의찻집 재회 연락', 'fortune-chat':'대화형상담',
  'love-secret-ai':'연애운 재회', 'tarot-mindscan':'속마음 썸', 'life-book-ai':'인생총운 기질',
};
const normalize = (text:string) => text.toLowerCase().replace(/[\s·]/g,'');
const services = new Map(POPULAR_SERVICES.map(item => [item.id,item]));
const paper = {'--yn-guide-paper': "url('/images/home/moon-paper-v1.webp')"} as CSSProperties;

export default function ReadingGuide({query='', quickEntry=false}:{query?:string; quickEntry?:boolean}) {
  const [selected, setSelected] = useState<number|null>(null);
  const id = useId();
  const term = normalize(query);
  const topic = topics[selected ?? 0];
  const seen = new Set<string>();
  const picks = (term ? topics.flatMap(t => [...t.picks]) : topic.picks).flatMap(([key, reason]) => {
    const service = services.get(key);
    if (!service || seen.has(key)) return [];
    if (term && ![service.name, ...(aliases[key] ?? '').split(' ')].some(word=>normalize(word).includes(term))) return [];
    seen.add(key);
    return [{service,reason}];
  });
  const explore = '/ggulggul/services/' + (term ? '?q=' + encodeURIComponent(query.trim().slice(0,90)) : '?focus=search');
  const pose = term ? 'discover' : selected===null ? 'greet' : topic.pose;
  const line = term ? '찾았다! 이 상담부터 살펴봐.' : selected===null
    ? '오늘은 뭐가 궁금해? 네 고민에 맞는 상담 세 개를 골라 줄게.' : topic.line;
  const showPicks = picks.length>0 && (!quickEntry || selected!==null);
  return <section className={styles.guide} aria-label="영냥이의 상담 추천">
    <div className={styles.head} style={paper}>
      {picks.length>0 && <div className={styles.portrait}>
        <ConsultationMotion pose={pose} line={line}>
          <img src="/assets/yeongnyangi/original/hero-480.webp" alt="" width={128} height={128} loading="lazy" decoding="async"/>
        </ConsultationMotion>
      </div>}
      <div className={styles.voice}>
        {picks.length>0 && <>
          <strong>{term ? '영냥이가 찾은 상담' : '영냥이의 추천'}</strong>
          <span aria-live="polite">{line}</span>
        </>}
        <a className={styles.moreLink} href={explore}>
          <Search size={15} aria-hidden="true"/>{term ? '전체 운세에서 이어 찾기' : '전체 운세 검색'}
        </a>
      </div>
    </div>
    {!term && <fieldset className={styles.topics} aria-label="추천받을 고민">
      {topics.map(({label},i)=><button key={label} type="button" aria-pressed={selected===i} aria-controls={id}
        onClick={()=>setSelected(selected===i ? null : i)}>{label}</button>)}
    </fieldset>}
    <div id={id} aria-live="polite" aria-atomic="true">
      {showPicks && <ul className={styles.list} data-compact={!term && selected===null || undefined}>
        {picks.map(({service,reason})=><li key={service.id}>
          <a href={service.href}>
            <img src={service.image} width={96} height={64} alt="" loading="lazy" decoding="async"/>
            <span><strong>{service.name}</strong>{(term || selected!==null) && <small>{reason}</small>}</span>
            <ChevronRight size={16} aria-hidden="true"/>
          </a>
        </li>)}
      </ul>}
    </div>
  </section>;
}
