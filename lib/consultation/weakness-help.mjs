// 약점 뒤에 "이렇게 하면 도움이 된다"가 이어지는지 판정하는 공통 규칙(2026-12-15 사용자 요구 원문:
// "타고난 사주라든지 기타 운세별로 단점이나 개선점을 언급한 이후 이런것을 하면 도움이 된다. 라는 식으로 제공이 되어야한다").
// 정본 docs/context/consultation-voice.md 1·4항. 모델을 부르지 않고 문장을 고치지도 않는다.
// 생성 뒤 보강(worker/yeongnyangi/fortune/counsel-help.ts, worker/lib/guardian-fortune-*.js)과
// 채점기(scripts/verify-consultation-voice.mjs 규칙 6)가 같은 판정을 쓴다 — 보강과 채점이 갈라지지 않게.
import { splitSentences } from './hedge-scrub.mjs';

// 따옴표 안의 말은 예로 든 대사이지 상담사가 짚은 약점·처방이 아니다.
const QUOTED = /["“][^"”]*["”]|['‘][^'’]*['’]/gu;
const plain = (sentence) => String(sentence ?? '').replace(QUOTED, ' ');

const WEAKNESS = /약점|단점|그림자|취약|함정|부담|버거|버겁|지치|지쳐|지친|소모|소진|번아웃|과해지|과해질|과하면|지나치|지나친|놓치기|놓치는|놓쳐|미루|압박|몰아붙|충동|조급|초조|불안|갈등|부딪|충돌|떠안|떠맡|끌어안|과부하|무너지|무너진|무너져|꺾이|꺾여|긴장감|피로감|뒤로\s*밀|오해|답답|서운|외로|망설|고집|회피|흔들리|흔들려|후회|주의할|주의해야|조심할|조심해야|경계해야|(?:조심|주의|경계)하(?:세요|십시오)|위험/u;
// 약점 낱말이 들어 있어도 이미 풀린 상태이거나 다른 뜻인 꼴("부담 없이", "흔들리지 않게", "그냥 지나치지 못하고").
const RESOLVED = /(?:부담|압박감?|불안감?|긴장감|피로감|과부하|갈등|충돌|오해|후회|위험|소모|고집|망설임|조급함?|답답함|서운함|충동)(?:이|을|를|은|는|도|과|와)?\s*(?:없|적(?=[은어고다게을])|덜|줄|낮|풀|사라|막|피하|피할|비켜|내려놓|가라앉|녹)|지나치지\s*(?:못|않|말)|(?:지치|미루|놓치|흔들리|무너지|꺾이|부딪히|망설이|떠안|몰아붙이|고집하|회피하)지(?:는|도)?\s*(?:말|않|마)|(?:지치|흔들리|무너지|망설이)는\s*(?:일|법)\s*(?:이\s*)?없|(?:지침|피로)(?:이|을)?\s*(?:줄|덜)/gu;

const TRY = '(?:봐|봐요|보자|보세요|보십시오|보시기|둬|둬요|두자|두세요|두십시오|주세요|주십시오)';
const CONCRETE = [
  // "…할까 봐"는 걱정이지 권유가 아니다.
  new RegExp(`(?<!까)(?<!까 )(?<=[가-힣]\\s?)${TRY}(?=[.!,)…~]|$)`, 'u'),
  /[가-힣](?:세요|십시오)(?=[.!,)…~]|$)/u,
  /(?:하|두|보|쓰|적|정하|나누|쉬|고르|세우|멈추|줄이|남기|만들|챙기|잡|묻|넘기|맞추|비우|지키|끊|열|닫|고치)자(?=[.!,]|$)/u,
  // 해라체(네오·흑월)의 명령 어미.
  /[가-힣](?:해라|봐라|둬라|두어라|어라|아라|여라|려라|워라|마라)(?=[.!,)…~]|$)/u,
  /(?:해야\s*할|해\s*볼|할)\s*(?:일|행동)은[^.!?]{4,}(?:거야|것이야|거예요|것이에요|것입니다|겁니다)/u,
];
const DUTY = /(?:해|둬|어|아|여|워|춰|눠|겨|려)야\s*(?:해|돼|합니다|해요|돼요|됩니다|한다|된다)(?=[\s.!,)]|$)/u;
// 깨달음이나 상태를 말하는 꼴("알아야 해", "달라져야 해")은 따라 할 행동이 아니다.
const COGNITIVE = /(?:알아|알아차려|기억해|주의해|조심해|명심해|이해해|인정해|읽어|감안해|유념해|받아들여|되어|돼|있어|없어|달라|달라져)야\s*(?:해|돼|합니다|해요|돼요|됩니다|한다|된다)|(?:조심|주의|경계|유의|명심|기억)(?:하(?:세요|십시오)|해라)/u;
const ADVICE = /는\s*(?:게|편이|것이|쪽이)\s*(?:좋아|좋습|좋겠|좋고|낫|나아|현명|유리|중요해|중요합|중요하|먼저야|먼저입|먼저예|필요)|연습이\s*필요|(?:권(?:해|할게|합니다|해요|하고\s*싶)|추천(?:해|할게|합니다|해요))(?=[\s.!,)]|$)/u;
/** 바로 따라 할 수 있게 권하는 문장인가(권유·청유·명령 어미). */
export function isConcreteAction(sentence) {
  const text = plain(sentence).trim();
  return Boolean(text) && !COGNITIVE.test(text) && CONCRETE.some((pattern) => pattern.test(text));
}
/** 행동을 권하는 문장인가. "…해야 해", "…하는 게 좋아" 꼴을 함께 본다. */
export function isActionSentence(sentence) {
  const text = plain(sentence).trim();
  return Boolean(text) && !COGNITIVE.test(text) && (isConcreteAction(text) || DUTY.test(text) || ADVICE.test(text));
}
/** 약점·마찰·위험을 짚는 문장인가. 그 낱말을 쓰며 행동을 권하는 문장은 처방 쪽이다. */
export function isWeaknessSentence(sentence) {
  const text = plain(sentence).replace(RESOLVED, ' ');
  return WEAKNESS.test(text) && !isActionSentence(sentence);
}

// "이렇게 하면 도움이 돼"처럼 뒤 문장을 여는 도입. 구체 행동은 다음 문장이 말해야 한다.
const LEAD = /(?:이렇게|다음처럼|이런\s*식으로|아래처럼)\s*(?:하|다루|풀|덜|해\s*보|나누|바꾸)[가-힣]*\s*도움이/u;
/** "…하면 도움이 돼" 꼴의 처방 문장인가. 'lead'는 다음 문장이 행동을 말해야 완성된다. @returns {'help'|'lead'|null} */
export function helpKind(sentence) {
  const text = plain(sentence);
  if (!/도움이\s*(?:돼|되|될|됩|된)/u.test(text) || /도움이\s*(?:되지|안\s*돼|안\s*되|될\s*수\s*없)/u.test(text)) return null;
  if (LEAD.test(text)) return 'lead';
  // "…에 집중하는 행동이 도움이 됩니다"도 처방이다(2026-12-18 2-6c 실호출: 못 알아봐 주제 처방이 한 번 더 붙었다).
  return /(?:면|것이|것은|게|만으로도|편이|일이|습관이|방법이|행동이)\s*[^.!?]{0,30}도움이/u.test(text) ? 'help' : null;
}

/** 처방을 여는 말 바로 앞에서 떼어 낼 접속어. 도입 문장이 그 자리를 대신한다. */
export const HELP_CONNECTIVE = /^(?:그래서|그러니까|그러니|따라서|그러므로|그렇기에|그럴\s*때는|이럴\s*때는|이럴\s*땐|그럴\s*땐|이럴\s*때일수록|그럴수록|(?:그런|이런)\s*날에는|다만|하지만|그리고|또한|게다가)\s*,?\s+/u;
/** '이렇게 바꾼 뒤 …'처럼 앞에서 말한 행동을 받는 문장은 처방의 첫 문장이 될 수 없다. */
export const HELP_BACKWARD = /^(?:이렇게|그렇게|이처럼|그처럼|이후|그\s*뒤)/u;
// 프롬프트의 '이렇게 하면 도움이 돼요'를 모델이 이름처럼 인용한 꼴. 2.1f 가디언 실호출: "…인성의 힘을 빌려, '이렇게 하면 도움이 돼요'라는 원칙을 실천해보세요."
const QUOTED_HELP = /["“”'‘’]\s*(이렇게\s*하면\s*도움이)\s*(?:돼요|돼|되어요|됩니다|된다)\s*[.!]?\s*["“”'‘’]\s*(?:이?라는|란|는)\s*[^.!?\n]{0,40}?(?=[.!?\n]|$)/gu;
/** 인용된 도입을 화자의 말로 푼다. 실제 행동은 뒤 문장이 말한다. @param {string} ending '돼'·'돼요'·'됩니다' */
export const unquoteHelp = (text, ending) => String(text ?? '').replace(QUOTED_HELP, (_all, head) => `${head} ${ending}`);

// '"어디까지 진행됐어요?" 하고 물어봐'는 한 문장이다. 닫는 따옴표 뒤가 인용을 잇는 말이면 앞부분과 붙인다.
const QUOTE_END = /["”'’]$/u;
const QUOTE_TAIL = /^(?:하고|하며|하면서|라고|이라고|라는|이라는|라며|이라며|처럼|같은|같이|정도|하는|한\s|은|는|이|가|을|를|와|과|도|만|에|로|으로|부터|까지|보다)(?=[\s가-힣,])/u;
/** 문단 하나를 문장으로 나눈다. 인용 대사와 그 뒤에 잇는 말은 한 문장으로 둔다. 이어 붙이면 원문과 같다. @returns {{ text: string, sep: string }[]} */
export function counselSentences(paragraph) {
  const out = [];
  for (const part of splitSentences(String(paragraph ?? ''))) {
    const last = out.at(-1);
    if (last && QUOTE_END.test(last.text.trimEnd()) && QUOTE_TAIL.test(part.text.trimStart())) {
      last.text += last.sep + part.text;
      last.sep = part.sep;
    } else out.push({ text: part.text, sep: part.sep });
  }
  return out;
}
export const sentencesOf = (paragraphs) => (paragraphs || []).flatMap((text) => counselSentences(text).map((part) => part.text.trim()).filter(Boolean));
/**
 * 장 하나(문단 배열)에서 첫 약점 뒤에 도움 문장이 이어지는지 본다.
 * 도입만 있고 행동이 없으면("이렇게 하면 도움이 돼"로 끝나면) 이어지지 않은 것으로 본다.
 * @param {string[]} paragraphs
 * @returns {{ weakness: string|null, followed: boolean }}
 */
export function weaknessFollowUp(paragraphs) {
  const sentences = sentencesOf(paragraphs);
  const at = sentences.findIndex(isWeaknessSentence);
  if (at < 0) return { weakness: null, followed: true };
  const followed = sentences.some((sentence, index) => {
    if (index < at) return false;
    const kind = helpKind(sentence);
    return kind === 'help' || (kind === 'lead' && sentences.slice(index + 1, index + 3).some((next) => isActionSentence(next) || helpKind(next) === 'help'));
  });
  return { weakness: sentences[at], followed };
}
