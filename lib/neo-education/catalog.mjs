// Original editorial exploration examples; no API payload, salary or aptitude scores.
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
export const NEO_EDUCATION_CATALOG_VERSION = 'neo-career-links-2026-11-29';
export const NEO_EDUCATION_SOURCES = freeze([
  { id: 'careernet-jobs', title: '커리어넷 직업백과', url: 'https://www.career.go.kr/cloud/w/job/list', publisher: '교육부·한국직업능력연구원 커리어넷', reviewedAt: '2026-11-29', usage: 'link-only' },
  { id: 'careernet-majors', title: '커리어넷 대학교 학과정보', url: 'https://www.career.go.kr/cloud/w/major/uList', publisher: '교육부·한국직업능력연구원 커리어넷', reviewedAt: '2026-11-29', usage: 'link-only' },
  { id: 'careernet-junior', title: '주니어커리어넷', url: 'https://www.career.go.kr/cloud/j/main/home', publisher: '교육부·한국직업능력연구원 커리어넷', reviewedAt: '2026-11-29', usage: 'link-only' },
]);
export const NEO_EDUCATION_SOURCE_POLICY = freeze({ mode: 'official-links', apiEnabled: false,
  approval: 'not-configured', commercialReuse: 'current-api-scope-unconfirmed',
  note: '공공데이터포털의 기존 직업정보는 출처표시 제1유형과 제3자 권리를 안내합니다. 현행 직업백과의 적용 범위와 담당자 승인을 확인하기 전에는 API 수집·재배포를 하지 않습니다.' });
// Fields are deliberately broad; a field is an invitation to explore, never a profession assignment.
const rows = [
  ['language', '언어·인문', ['language'], ['국어', '외국어', '역사'], ['국어국문학', '언어학', '역사학'], '편집·번역·인문 연구', '글과 자료를 읽고 의미를 비교해 전달하는 일', '같은 장면을 글과 말로 다르게 설명해 보기', '도서관·문화기획'],
  ['education', '교육·학습지원', ['people', 'language'], ['국어', '사회'], ['교육학', '평생교육'], '교육 콘텐츠·학습지원', '배우는 사람의 질문을 듣고 이해를 돕는 자료를 만드는 일', '친구에게 좋아하는 놀이의 규칙을 설명해 보기', '콘텐츠 편집·공공 프로그램'],
  ['society', '사회·공공·법', ['people', 'language'], ['사회', '역사', '국어'], ['사회학', '행정학', '법학'], '정책 조사·공공서비스', '사람들의 필요와 규칙을 조사하고 개선안을 정리하는 일', '동네에서 함께 지킬 규칙과 그 이유를 토론하기', '지역문화·비영리 기획'],
  ['business', '경영·기획', ['people', 'numbers'], ['사회', '수학'], ['경영학', '경제학'], '서비스 기획·운영', '필요한 자원과 역할을 정리해 일을 진행하는 일', '가상의 작은 행사에 필요한 역할과 준비물을 적기', '문화행사·사회적 활동'],
  ['math', '수학·데이터', ['numbers', 'technology'], ['수학', '정보'], ['수학', '통계학', '데이터과학'], '자료 분석·통계', '자료의 규칙과 차이를 살피고 설명하는 일', '생활 속 자료를 모아 간단한 표나 그래프로 표현하기', '사회조사·스포츠 기록'],
  ['science', '자연과학·연구', ['science', 'numbers'], ['과학', '수학'], ['물리학', '화학', '생명과학'], '실험·기초 연구', '질문을 세우고 관찰한 내용을 비교해 설명하는 일', '안전한 생활 재료의 변화 과정을 관찰해 기록하기', '과학 소통·전시'],
  ['software', '소프트웨어·디지털', ['technology', 'numbers'], ['정보', '수학'], ['컴퓨터공학', '소프트웨어학'], '소프트웨어·디지털 서비스', '사용자의 필요를 순서와 규칙으로 바꾸고 작동을 확인하는 일', '블록 코딩이나 종이 순서도로 간단한 문제 풀기', '디지털 디자인·교육 콘텐츠'],
  ['engineering', '공학·로봇', ['technology', 'making', 'science'], ['과학', '수학', '기술'], ['기계공학', '전자공학', '로봇공학'], '장치 설계·공학 실험', '물건의 구조를 살피고 작동 방법을 설계하는 일', '종이 구조물을 만들고 모양에 따른 차이 비교하기', '제품 디자인·정비 탐색'],
  ['architecture', '건축·공간', ['making', 'arts', 'numbers'], ['기술', '미술', '수학'], ['건축학', '실내디자인'], '건축·공간 설계', '사람의 움직임과 생활을 고려해 공간을 계획하는 일', '종이로 편안한 방의 배치를 만들고 이유 설명하기', '전시 디자인·도시 탐색'],
  ['environment', '환경·생태', ['science', 'making'], ['과학', '사회'], ['환경학', '생태학', '산림학'], '생태 관찰·환경 기획', '생물과 생활환경의 관계를 관찰하고 개선하는 일', '산책하며 계절에 따라 달라지는 풍경을 기록하기', '환경교육·공원 운영'],
  ['health', '보건·돌봄', ['people', 'science'], ['과학', '사회'], ['보건학', '간호학', '재활 관련 학과'], '보건 정보·돌봄 지원', '사람의 일상을 돕는 절차와 생활환경을 살피는 일', '누구나 편하게 사용할 물건이나 공간을 찾아보기', '복지 기획·보건 소통'],
  ['design', '디자인·미술', ['arts', 'making', 'technology'], ['미술', '기술'], ['시각디자인', '산업디자인', '미술'], '시각·제품 디자인', '쓰임과 메시지를 색·형태·배치로 표현하는 일', '같은 안내문을 두 가지 그림과 배치로 표현하기', '전시 기획·디지털 콘텐츠'],
  ['media', '미디어·이야기', ['language', 'arts', 'technology'], ['국어', '미술', '정보'], ['미디어학', '영상학', '문예창작'], '영상·이야기 콘텐츠', '이야기와 정보를 글·그림·소리로 구성하는 일', '사진 없이 그림 세 장으로 짧은 이야기 만들기', '교육 콘텐츠·편집'],
  ['music', '음악·공연', ['arts', 'movement'], ['음악', '체육', '국어'], ['음악', '공연예술', '문화예술경영'], '음악·공연 제작', '소리와 움직임으로 표현하고 함께 공연을 준비하는 일', '몸동작이나 생활 소리로 짧은 리듬 만들기', '공연 기획·음향 탐색'],
  ['sport', '스포츠·움직임', ['movement', 'people'], ['체육', '과학'], ['체육학', '스포츠과학'], '스포츠 지도·행사 운영', '움직임과 규칙을 이해하고 참여를 돕는 일', '안전한 놀이의 규칙을 바꾸고 참여 느낌 비교하기', '레저 기획·스포츠 기록'],
  ['food', '식품·생활기술', ['making', 'science'], ['기술·가정', '과학'], ['식품학', '조리학', '생활과학'], '식품 개발·생활기술', '재료와 생활 도구의 쓰임을 살피고 만드는 일', '보호자와 함께 재료의 색과 모양을 비교해 보기', '식문화 콘텐츠·제품 기획'],
  ['agriculture', '농생명·동물', ['science', 'making', 'people'], ['과학', '기술'], ['농생명과학', '동물자원학'], '식물 재배·동물 환경', '생명의 성장과 돌봄에 필요한 환경을 관찰하는 일', '식물의 잎 변화를 꾸준히 관찰하고 돌봄 기록하기', '생태교육·농업 기술'],
  ['tourism', '관광·문화서비스', ['people', 'language', 'movement'], ['사회', '외국어', '역사'], ['관광학', '문화콘텐츠'], '지역문화·여행 기획', '지역의 이야기를 살피고 사람들의 경험을 구성하는 일', '동네에서 소개하고 싶은 장소 세 곳의 안내 지도 그리기', '문화행사·공공 안내'],
];
export const NEO_EDUCATION_CAREER_CATALOG = freeze(rows.map(([id, title, interests, subjects, majors, role, work, practice, alternative]) => ({
  id, title, interests, subjects, majors, role, work, practice, alternative,
  sourceIds: ['careernet-jobs', 'careernet-majors'], informationBasis: 'original-editorial-exploration',
})));

export function neoEducationAgeActivity(field, stage) {
  const actions = {
    preschool: `놀이로 짧게 만나 보세요. ${field.practice}. 잘했는지보다 다시 해 보고 싶은지 물어보세요.`,
    'primary-lower': `함께 한 번 해 보고 아이가 설명할 시간을 주세요. ${field.practice}.`,
    'primary-upper': `${field.practice}. 방법을 한 가지 바꿔 다시 해 보고 재미있었던 차이를 적어 보세요.`,
    middle: `${field.practice}. 관심이 남으면 관련 동아리·도서·직업인 이야기를 서로 비교해 보세요.`,
    high: `${field.practice}. 관련 과목의 실제 수업 내용과 학과 교육과정을 공식 페이지에서 비교해 보세요.`,
    transition: `${field.practice}. 작은 프로젝트 경험과 공식 학과·직무 정보를 비교한 뒤 다음 선택을 정리해 보세요.`,
  };
  if (!Object.hasOwn(actions, stage)) throw new Error('NEO_EDUCATION_STAGE_INVALID');
  return actions[stage];
}
