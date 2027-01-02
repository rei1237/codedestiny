'use client';

import ConsultationMotion from './ConsultationMotion';
import {useState, type ReactNode} from 'react';
import {readingIntros, readingTopics, topicSamples} from '../_lib/reading-intros.mjs';
import styles from './reading-intro.module.css';

type CoverCopy = {title:string; intro:string; cta:string};
type SampleCopy = {question:string; example:string; card?:string; name?:string};
type FAQCopy = {faq:string; answer:string};

export function ReadingCover({id, titleId=id, copy, title, intro, art, illustration, label, price, href, onStart, children}:{
  id:string; titleId?:string; copy:CoverCopy; title?:string; intro?:string; art?:string; illustration?:ReactNode; label:string;
  price:ReactNode; href:string; onStart?:()=>void; children?:ReactNode;
}) {
  const sky=id==='horary'||id==='prashna';
  const Label=sky?'h1':'span';
  const Title=sky?'h2':'h1';
  return <div className={styles.cover} data-yn-detail={id}>
    <div className={styles.art}>
      {illustration || <img src={'/images/service-introductions/yeongnyangi-'+art+'-960.webp'}
        srcSet={[640,960].map(width=>'/images/service-introductions/yeongnyangi-'+art+'-'+width+'.webp '+width+'w').join(', ')}
        sizes="(min-width: 820px) 600px, 100vw" alt="" width={960} height={640} loading="eager"/>}
    </div>
    <div className={styles.caption}>
      <Label className={styles.label}><span className="moon-ornament" aria-hidden="true"/>{label}</Label>
      <Title className={styles.title} data-cd-copy={'detail.cat.'+titleId+'.title'}>{title || copy.title}</Title>
      <p data-cd-copy={'detail.cat.'+titleId+'.intro'}>{intro || copy.intro}</p>
      <div className={styles.price} data-price="">{price}</div>
      <a href={href} className={styles.start} onClick={onStart}><span data-cd-copy={'detail.cat.'+id+'.cta'}>{copy.cta}</span><span aria-hidden="true">→</span></a>
    </div>
    {children && <nav className={styles.nav} aria-label="상담 안내 바로가기">{children}</nav>}
  </div>;
}

export function ReadingFaq({id,copy}:{id:string;copy:FAQCopy}) {
  return <details className={styles.faq} id="yn-reading-faq">
    <summary><span data-cd-copy={'detail.cat.'+id+'.faq'}>{copy.faq}</span></summary>
    <p data-cd-copy={'detail.cat.'+id+'.answer'}>{copy.answer}</p>
  </details>;
}

export function ReadingSample({id,copy,title}:{id:string;copy:SampleCopy;title:string}) {
  const [turned,setTurned]=useState(false);
  const reversed=id==='tarot';
  const tarot=reversed||Boolean(copy.card);
  return <section id="yn-reading-sample" className={styles.sample}>
    <div className={styles.story}>
      <ConsultationMotion size="sample" pose={tarot?(turned?'discover':'tarot'):id.startsWith('saju')?'read':id.startsWith('sukuyo')?'comfort':'discover'} line={tarot&&!turned?copy.question:copy.example}/>
      <span className={styles.label}>{title} · 가상 예시</span>
      <h2 data-cd-copy={'detail.cat.'+id+'.question'}>{copy.question}</h2>
      {tarot && <button type="button" className={styles.card} aria-expanded={turned} onClick={()=>setTurned(!turned)}>
        <span className={styles.flip} data-reversed={reversed||undefined}><img width={120} height={200} loading="lazy" src="/assets/yeongnyangi/tarot/v1/back-600.webp" alt=""/>
          <img width={120} height={200} loading="lazy" src={'/assets/yeongnyangi/tarot/v1/'+(copy.card||'S09')+'-600.webp'} alt=""/></span>
        {turned?(reversed?'소드 나인 · 역방향':copy.name+' · 정방향'):'예시 카드 뒤집기'}
      </button>}
      <p hidden={tarot&&!turned} aria-live="polite" data-cd-copy={'detail.cat.'+id+'.example'}>{copy.example}</p>
    </div>
  </section>;
}

type Props={domain:string; productId:string; kind:string; label:string; tier:string; amount:string; contents:string[]};
export default function ReadingIntro({domain,productId,kind,label,tier,amount,contents}:Props) {
  const id=domain==='fusion'?productId.replaceAll('_','-'):domain;
  const key=id+'-'+kind;
  const copy=readingIntros[id as keyof typeof readingIntros];
  const topic=Object.hasOwn(readingTopics,key)?readingTopics[key as keyof typeof readingTopics]:null;
  if(!copy)return null;
  const titleId=topic?key:id;
  const parts=topic?topicSamples[key as keyof typeof topicSamples]:null;
  const sample=parts?{question:parts[0],example:parts[1],card:parts[2],name:parts[3]}:copy;
  const sampleTitle=topic||domain==='fusion'?label:domain==='tarot'?'지금의 선택':'기본 해석';
  return <div key={titleId} className={styles.detail}>
    <ReadingCover id={id} titleId={titleId} copy={copy} title={topic?.[0]} intro={topic?.[1]} art={id} label={label}
      price={<><span>{tier} · {contents.length}개 챕터</span><strong>{amount}</strong></>}
      href={domain==='tarot'?'#consultation-question':'#yn-reading-input'}>
      <a href="#yn-reading-sample">결과 예시</a>
      <a href="#yn-reading-contents" onClick={()=>{const node=document.getElementById('yn-reading-contents');if(node instanceof HTMLDetailsElement)node.open=true;}}>풀이 구성</a>
      <a href="#yn-reading-tiers">가격 비교</a>
      <a href="#yn-reading-options">상담 변경</a>
    </ReadingCover>
    <ReadingSample id={titleId} copy={sample} title={sampleTitle}/>
    <details className={styles.faq} id="yn-reading-contents">
      <summary>{tier} · 선택한 상담의 목차 <small>{contents.length}개 챕터</small></summary>
      <ol>{contents.map((chapter,i)=><li key={i}>{chapter}</li>)}</ol>
    </details>
    {'faq' in copy && <ReadingFaq id={id} copy={copy}/>}
  </div>;
}
