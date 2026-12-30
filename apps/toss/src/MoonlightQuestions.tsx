import {useState} from 'react';
import {concernGroups,filterConcerns,questionCheckoutHref,questionGuides} from '../../../lib/fortune/question-journey';

const groups=['전체',...concernGroups];
export default function MoonlightQuestions(){
  const [search,setSearch]=useState('');
  const [group,setGroup]=useState('전체');
  const matches=search.trim()||group!=='전체'?filterConcerns(search,group):questionGuides;
  return <section className="moonlight-questions" aria-labelledby="moonlight-questions-title">
    <h2 id="moonlight-questions-title">지금, 어떤 마음인가요?</h2>
    <div className="directory-filters ask-groups" role="group" aria-label="고민 고르기">{groups.map(name=><button key={name} type="button" aria-pressed={group===name} onClick={()=>setGroup(name)}>{name}</button>)}</div>
    <label>고민으로 질문 찾기<input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="재회, 이직, 돈…"/></label>
    <ul>{matches.map(guide=><li key={guide.id}><a href={questionCheckoutHref(guide)}><small>{guide.group}</small><strong>{guide.question}</strong><span aria-hidden>›</span></a></li>)}</ul>
    {matches.length===0&&<p role="status">맞는 질문이 없으면 <a href="/yeongnyangi/fortune/?flow=question">내 고민을 직접 적어 주세요.</a></p>}
  </section>;
}
