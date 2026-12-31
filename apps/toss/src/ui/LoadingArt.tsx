// 웹 대기 화면(ds LoadingScene)처럼 연이·영냥이 그림과 함께 기다림을 알린다. 글자만 뜨던 Suspense 대기 화면을 대신한다.
// 스타일은 main.tsx 가 ui/loading-art.css 로 전역에 싣는다(테스트 번들은 CSS 를 못 읽는다).
export default function LoadingArt({text}:{text:string}){
 return <div className="toss-loading" role="status" aria-live="polite"><img src="/images/brand/yeoni-yeongnyangi-loading-v2-480.webp" alt="" width={480} height={720} decoding="async"/><p>{text}</p></div>;
}
