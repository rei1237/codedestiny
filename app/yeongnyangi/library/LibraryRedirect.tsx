'use client';
import {useEffect} from 'react';

// FLOW_V2 STEP 7(2026-12-19 사용자 결정): 영냥이 상담 기록은 꿀꿀운세 보관함의 '영냥이만 보기'로 합쳐 읽는다.
// 옛 주소(메일·북마크·앱 링크)는 그대로 두고, lang 등 기존 질의는 지킨 채 /records/?source=yeongnyangi 로 옮긴다.
export const RECORDS_HREF='/records/?source=yeongnyangi';
export function recordsHrefFrom(search:string){
 const params=new URLSearchParams(search);
 params.set('source','yeongnyangi');
 return `/records/?${params}`;
}
export default function LibraryRedirect(){
 useEffect(()=>{window.location.replace(recordsHrefFrom(window.location.search)+window.location.hash);},[]);
 return <main style={{padding:'48px 20px',textAlign:'center'}}><p>영냥이 상담 기록은 이제 보관함에서 함께 볼 수 있어요.</p><p><a href={RECORDS_HREF}>보관함에서 영냥이 상담 보기</a></p></main>;
}
