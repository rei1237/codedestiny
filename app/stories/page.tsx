import {StoryCharacterCount, StoryHubText, StoryHubEpisodeTitle, StoryHubLink as Link} from "./StoryHubCopy";
import StoryEdition from "./StoryEdition";
import { StoryContinueLink } from "./StoryReaderTools";
import StoryIntegrityNote from "../components/StoryIntegrityNote";
import YehwaCard from "../components/service-intro/YehwaCard";
import { buildSeoMetadata } from "../../lib/seo";
import { buildBreadcrumbJsonLd } from "../../lib/structured-data";
import {
  ARC_GUIDE_LINKS,
  STORY_ARCS,
  STORY_EPISODES,
  STORY_LOGLINES,
  STORY_SPEAKERS,
  countKorean,
  readingMinutes,
} from "../../lib/stories/vn";

export const metadata = buildSeoMetadata({
  path: "/stories",
  title: "연이의 운명 노벨 — 사주로 걷는 73화 판타지 | 꿀꿀 운세",
  description:
    "평범한 대학생이 꽃돼지가 되어 십성의 섬과 자미두수·점성술·베다·타로의 네 하늘을 건너는 73화 완결 창작 소설. 두 세계 중 삶의 터전을 고르는 두 가지 결말을 함께 읽을 수 있습니다.",
  keywords: ["연이의 운명 노벨", "사주 소설", "운세 웹소설", "십성 판타지", "코드데스티니 스토리"],
});

const TOTAL_KOREAN = STORY_EPISODES.reduce((sum, episode) => sum + countKorean(episode), 0);
const TOTAL_MINUTES = STORY_EPISODES.reduce((sum, episode) => sum + readingMinutes(episode), 0);

const CHARACTERS = [
  { key: "yeon", role: "꽃돼지가 된 첫날, 운명 앱에 별점 하나부터 매긴 대학생. 목소리를 잃으면 칠판을 들고 따진다." },
  { key: "neo", role: "연이가 영냥이라고 부르는 흰 고양이. 규칙은 꼬박꼬박 따지면서 연이가 위험할 때는 제 몸부터 내민다." },
  { key: "geo", role: "저쪽은 아직 사람 손이다. 연이가 앞발을 들기도 전에 거울 너머에서 먼저 손을 흔든다." },
  { key: "moka", role: "노래가 금지된 섬에서 랩을 하는 수달 요리사. 들키면 박자 좀 넣어 레시피를 읽었을 뿐이라고 잡아뗀다." },
  { key: "yun", role: "처음 본 연이에게 궁합을 봐 주겠다며 태어난 시각을 묻는 점술가. 정작 제 생시를 잃어 집에 못 간다." },
  { key: "rab", role: "자칭 최약체, 청토끼 금융의 주인. 웃으며 내미는 계약서에는 당신의 남은 시간이 걸려 있다." },
  { key: "mu", role: "별들의 궁에 사는 소년이자 관록궁 문지기. 모카의 오랜 친구로, 무대에 서면 떨려서 꼭 눈을 감고 노래했다." },
  { key: "crow", role: "식상의 섬 재판관. 연이가 하루에 감탄사를 마흔일곱 번이나 썼다며 깃털 망치를 두드린다." },
  { key: "ln", role: "언덕 위 빵집의 막내. 어제 만난 윤달을 오늘은 처음 보는 손님처럼 맞는다." },
  { key: "pje", role: "맑은 날에도 검은 우산을 드는 옆집 사람. 연이가 우산을 반쯤 기울여 주자 애써 지키던 표정이 흐트러진다." },
  { key: "heuk", role: "남의 얼굴을 빌려 쓰는 일식. 가장 익숙한 목소리로 가장 듣고 싶던 말을 건넨다." },
  { key: "god", role: "연이의 항의를 받는 운명 고객센터의 우주. 대기 순번이 무한대라 목소리 한 번 듣기가 하늘의 별 따기다." },
];

// 회차 페이지(app/stories/[episode]/page.tsx)와 같은 계층을 허브에서도 내보낸다.
// 여기가 빠지면 검색 결과의 경로가 회차에서만 그려지고 허브는 맨 URL 로 남는다.
// 이어 읽기 링크가 저장된 회차 id 를 확인하고 번호를 붙일 때 쓴다(본문은 넘기지 않는다).
const CONTINUE_EPISODES = STORY_EPISODES.map(({ slug, no }) => ({ slug, no }));

const storiesBreadcrumbJsonLd = buildBreadcrumbJsonLd([
  { name: "홈", path: "/" },
  { name: "연이의 운명 노벨", path: "/stories/" },
]);

export default function StoriesHubPage() {
  return (
    <StoryEdition>
    <main className="mx-auto w-full max-w-4xl px-4 py-10 text-slate-100 md:px-6 md:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storiesBreadcrumbJsonLd) }}
      />
      <YehwaCard as="header">
        <p>Code Destiny Novel</p>
        <h1><StoryHubText>
          연이의 운명 노벨
        </StoryHubText></h1>
        <p><StoryHubText>
          “나는 동의한 적이—” 항의가 끝나기도 전에 대학생 연이는 꽃돼지가 됐습니다. 고객센터 대기 순번은 무한대. 집에 가는 길을 아는 건 제 이름도 안 알려 주는 흰 고양이 한 마리뿐입니다.
        </StoryHubText></p>
        <p><StoryHubText>
          전체 분량은 한글 약 </StoryHubText><StoryCharacterCount tenThousands={Math.round(TOTAL_KOREAN / 10000)} /><StoryHubText>만 자, 처음부터 끝까지 읽는 데
          대략 </StoryHubText>{Math.round(TOTAL_MINUTES / 60)}<StoryHubText>시간 남짓 걸립니다. 아래 목차에서 원하는 화로 바로
          들어갈 수 있고, 연출과 음악이 함께 흐르는</StoryHubText>{" "}
          <Link href="/codedestiny-novel.html" className="text-amber-100 underline"><StoryHubText>
            비주얼 노벨 버전
          </StoryHubText></Link><StoryHubText>
          으로도 같은 이야기를 읽을 수 있습니다.
        </StoryHubText></p>
      </YehwaCard>

      <StoryContinueLink episodes={CONTINUE_EPISODES} />

      <YehwaCard as="section" id="world" ornament={false} className="mt-8">
        <h2><StoryHubText>세계관 · 빵 한 개에 내 시간 3분</StoryHubText></h2>
        <p><StoryHubText>
          재성의 섬에서 빵을 사면 내 시계에서 3분이 빠집니다. 길을 물어도 30초가 들죠. 그럼 지름길을 묻는 데는 얼마까지 쓸 수 있을까요?
        </StoryHubText></p>
        <p><StoryHubText>
          연이가 태어난 때를 여덟 글자로 적은 사주 명식이 이 세계의 지도입니다. 나와 닮은 사람을 뜻하는 비겁의 섬에서는 거울 속 연이도 자기가 진짜라고 우깁니다. 표현을 뜻하는 식상의 섬에서는 노래를 부르면 재판에 넘겨지고요.
        </StoryHubText></p>
        <p><StoryHubText>
          강 너머에는 자미두수의 열두 궁, 서양 점성술의 열두 집, 베다의 스물일곱 달집, 타로의 스물두 장이 기다립니다. 작품에 담긴 설정의 바탕이 궁금하다면</StoryHubText>{" "}
          <Link href="/saju/ten-gods/" className="text-amber-100 underline"><StoryHubText>
            십성 해석 가이드
          </StoryHubText></Link><StoryHubText>
          와</StoryHubText>{" "}
          <Link href="/ziwei/guide/" className="text-amber-100 underline"><StoryHubText>
            자미두수 명반 읽는 법
          </StoryHubText></Link><StoryHubText>
          을 함께 보시길 권합니다.
        </StoryHubText></p>
        <p><StoryHubText>
          섬마다 만나는 인물과 장소는</StoryHubText>{" "}
          <Link href="/world/" className="text-amber-100 underline"><StoryHubText>
            캐릭터와 세계관
          </StoryHubText></Link>
          {" "}<StoryHubText>페이지에 정리해 두었습니다. 그 페이지도 1부와 2부 초입까지만 다룹니다.
        </StoryHubText></p>
      </YehwaCard>

      <YehwaCard as="section" id="characters" ornament={false} className="mt-8">
        <h2><StoryHubText>등장인물</StoryHubText></h2>
        <dl className="mt-4 space-y-3">
          {CHARACTERS.map((character) => (
            <div key={character.key} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <dt className="text-sm font-semibold text-slate-100"><StoryHubText>{STORY_SPEAKERS[character.key]}</StoryHubText></dt>
              <dd className="mt-1 break-keep text-sm leading-7 text-slate-300"><StoryHubText>{character.role}</StoryHubText></dd>
            </div>
          ))}
        </dl>
      </YehwaCard>

      <YehwaCard as="section" id="arcs" ornament={false} className="mt-8">
        <h2>{STORY_ARCS.length}<StoryHubText>개 아크 구성</StoryHubText></h2>
        <div className="mt-4 space-y-4">
          {STORY_ARCS.map((arc) => {
            const episodes = STORY_EPISODES.slice(arc.from, arc.to + 1);
            const korean = episodes.reduce((sum, episode) => sum + countKorean(episode), 0);
            const guide = ARC_GUIDE_LINKS[arc.key];
            return (
              <div key={arc.key} className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4">
                <h3 className="text-base font-semibold text-slate-50"><StoryHubText>{arc.title}</StoryHubText></h3>
                <p className="mt-2 break-keep text-sm leading-7 text-slate-300"><StoryHubText>{arc.summary}</StoryHubText></p>
                <p className="mt-2 text-xs text-slate-400">
                  {episodes.length}<StoryHubText>화 · 한글 약 </StoryHubText>{korean.toLocaleString()}<StoryHubText>자
                  </StoryHubText>{guide ? (
                    <>
                      <StoryHubText>{" · 관련 가이드 "}</StoryHubText>
                      <Link href={guide.href} className="text-amber-100 underline">
                        <StoryHubText>{guide.label}</StoryHubText>
                      </Link>
                    </>
                  ) : null}
                </p>
              </div>
            );
          })}
        </div>
      </YehwaCard>

      <YehwaCard as="section" id="toc" ornament={false} className="mt-8">
        <h2><StoryHubText>전체 목차 — </StoryHubText>{STORY_EPISODES.length}<StoryHubText>화</StoryHubText></h2>
        <ol className="mt-4 space-y-2">
          {STORY_EPISODES.map((episode) => (
            <li key={episode.slug}>
              <Link
                href={`/stories/${episode.slug}/`}
                className="block rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 transition hover:border-amber-200/40 hover:bg-white/[0.08]"
              >
                <p className="text-xs text-slate-400">
                  {episode.no}<StoryHubText> · 읽는 시간 약 </StoryHubText>{readingMinutes(episode)}<StoryHubText>분
                </StoryHubText></p>
                <p className="mt-1 text-sm font-semibold text-slate-100"><StoryHubEpisodeTitle id={episode.slug}>{episode.title}</StoryHubEpisodeTitle></p>
                <p className="mt-1 break-keep text-xs leading-6 text-slate-300">
                  <StoryHubText>{STORY_LOGLINES[episode.slug] || ""}</StoryHubText>
                </p>
              </Link>
            </li>
          ))}
        </ol>
      </YehwaCard>

      <StoryIntegrityNote />
    </main>
    </StoryEdition>
  );
}
