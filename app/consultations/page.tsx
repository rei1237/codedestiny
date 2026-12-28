import ConsultationsRedirect from './ConsultationsRedirect';
export const metadata = { title: '상담 고르기 | 꿀꿀 운세', description: '고민에 맞는 운명 찻집, 팩폭 전략실, 초융합 운세와 마스터 인연의 서를 비교해 보세요.', robots: {index:false, follow:false} };
// 옛 상담 목록 주소. 웹은 워커가 301 로 먼저 옮기고, 워커가 없는 앱은 이 화면이 둘러보기로 옮긴다.
export default function Page() {
  return <ConsultationsRedirect />;
}
