import {finalConsonant} from '../speech-register';

/**
 * 연이 한 질문 상담의 말끝을 해요체로 맞춘다(2026-12-31 실호출: 영냥이 반말로 적힌 성향 자료를 첫 장이 그대로 옮겼다).
 * 자료를 넘길 때와 생성된 글을 마무리할 때 같은 함수를 쓴다. 따옴표 안의 예시 문장은 손님이 보낼 말이므로 두고,
 * 뜻이 갈리는 말끝은 고치지 않는다.
 */
const NOUNS=/(?:이해|오해|새해|올해|손해|방해|피해|공해|견해|용어|단어|언어|영어|국어|자아|육아|유아|배려|염려|격려|고려|우려|파워|벌써|분야|시야|심야|페이지|그래야|어야|아야|해야|기와)$/u;
const BE_NOUN=/(?:풀이|높이|깊이|길이|넓이|놀이|먹이|벌이|쓰임새|맞이)$/u;
const be=(noun:string)=>BE_NOUN.test(noun)?noun+'예요':noun.endsWith('이')&&noun.length>1&&finalConsonant(noun[noun.length-2])?noun.slice(0,-1)+'이에요':noun+(finalConsonant(noun)?'이에요':'예요');
const PLAIN:[RegExp,string][]=[[/(?:한|하)다$/u,'해요'],[/(?:된|되)다$/u,'돼요'],[/([있없었았겠했였렸졌됐왔갔봤줬켰웠쳤췄꼈썼])다$/u,'$1어요'],[/([좋같많않맞])(?:는)?다$/u,'$1아요'],[/싶다$/u,'싶어요'],[/괜찮다$/u,'괜찮아요'],[/린다$/u,'려요'],[/긴다$/u,'겨요'],[/진다$/u,'져요'],[/킨다$/u,'켜요'],[/난다$/u,'나요'],[/든다$/u,'들어요'],[/보인다$/u,'보여요'],[/어렵다$/u,'어려워요'],[/쉽다$/u,'쉬워요'],[/아니다$/u,'아니에요'],[/간다$/u,'가요'],[/온다$/u,'와요'],[/준다$/u,'줘요'],[/본다$/u,'봐요']];
const CASUAL=/(?:해|돼|[줘둬꿔춰놔]|[있없었았겠했였렸졌됐왔갔봤줬켰웠쳤췄꼈썼싶]어|[늦깊길짧적넓높싫]어|[좋같많않맞찾받남살알잡담][아]|워|[져켜쳐펴]|(?:남|생|옮|챙|즐|숨|넘|당)겨|느껴|려|(?:살아|일어|나타|늘어|드러|빛)나|보여|쓰여|모여|(?:둘|불|눌|흘|물)러|[달몰골올]라|(?:보|끝|지|해|꺼|겨|러|타)내|(?:나|도|아|어|가)와|(?:나|아|어|다|려)가|커져|(?<![가-힣])[커써떠와가])$/u;
const COMMAND=/(?:^|[가-힣])봐$/u;

function politeWord(word:string,before:string):string{
 if(/(?:요|죠)$/u.test(word)||NOUNS.test(word)||/니다$/u.test(word)&&finalConsonant(word.slice(0,-2))===17)return word;
 if(/니까$/u.test(word))return word.length>2&&finalConsonant(word.slice(0,-2))!==17?word+'요':word;
 if(word==='이야')return '이에요';
 if(/아니야$/u.test(word))return word.slice(0,-1)+'에요';
 if(/야$/u.test(word)&&word.length>1)return be(word.slice(0,-1));
 // "다른가 봐"는 추측, "상관격으로 봐"는 풀이라 권하는 말로 바꾸지 않는다.
 if(COMMAND.test(word))return word==='봐'&&/(?:나|가|로|게)$/u.test(before)?'봐요':word.slice(0,-1)+'보세요';
 if(word==='마'&&/지$/u.test(before))return '마세요';
 if(/보자$/u.test(word))return word.slice(0,-2)+'봐요';
 if(/(?:거|겠|있|없|같|하|되|렇|았|었|였|했|맞|좋|내|많|크|쉽|르|느|[가-힣]이)지$/u.test(word))return word.slice(0,-1)+'죠';
 if(/[가-힣](?:게|까)$/u.test(word)&&(word.charCodeAt(word.length-2)-0xac00)%28===8)return word+'요';
 if(/(?:겠|있|없|하|좋|같|이|았|었|했|되|렇)네$/u.test(word)||/(?:는|은|인|한|런|던)데$/u.test(word))return word+'요';
 for(const [from,to] of PLAIN)if(from.test(word))return word.replace(from,to);
 if(/[가-힣]이다$/u.test(word))return be(word.slice(0,-1));
 return CASUAL.test(word)?word+'요':word;
}
const COUNTED='(?:기둥|가지|개|장|번|글자|문장|단계|자리|곳|명|사람|시|달|해|주|칸|줄|계절|방향|갈래|시간|살|배|편|마디|단어|군데)';
const ADDRESS:[RegExp,string][]=[
 [/(?<![가-힣])(?:너에게|너한테|네게)(?![가-힣])/gu,'손님께'],[/(?<![가-힣])(?:너를|널)(?![가-힣])/gu,'손님을'],[/(?<![가-힣])(?:너와|너랑)(?![가-힣])/gu,'손님과'],
 [/(?<![가-힣])너(도|만의|만)(?![가-힣])/gu,'손님$1'],[/(?<![가-힣])네가(?![가-힣])/gu,'손님이'],[/(?<![가-힣])(?:너는|넌)(?![가-힣])/gu,'손님은'],[/(?<![가-힣])너의(?![가-힣])/gu,'손님의'],[/(?<![가-힣])네\s+바탕/gu,'타고난 바탕'],[new RegExp(`(?<![가-힣])네\\s+(?=[가-힣])(?!먼저|지금|다시|충분히|그래|그렇|이제|괜찮|좋|맞|연락|해)(?!${COUNTED}(?:은|는|이|가|을|를|의|로|에|도|만|와|과|씩|째|동안|중|모두|마다)?(?![가-힣]))`,'gu'),'손님의 '],
];
const outsideQuotes=(text:string,edit:(plain:string)=>string)=>{
 const kept:string[]=[];
 const masked=text.replace(/"[^"\n]*"|“[^”\n]*”|‘[^’\n]*’|(?<![\p{L}\p{N}])'[^'\n]*'/gu,quote=>`\uE000${kept.push(quote)-1}\uE001`);
 return edit(masked).replace(/\uE000(\d+)\uE001/gu,(_,index)=>kept[Number(index)]);
};
export const yeoniPolite=(text:string):string=>outsideQuotes(text,plain=>ADDRESS.reduce((line,[from,to])=>line.replace(from,to),plain)
 .replace(/(?:([가-힣]+)(\s+))?([가-힣]+)(?=[.!?~…]+(?:\s|$|[)\]]))/gu,(whole,before='',gap='',word)=>{const next=politeWord(word,before);return next===word?whole:before+gap+next;}));

/** 상대의 마음은 명식으로 알 수 없다. 상대를 주어로 감정을 단정하거나 점치는 문장만 덜고, 조건문과 모른다고 말하는 문장은 둔다. */
const OTHER=/(?:상대(?:방|편)?|그\s?사람|그분)(?:은|는|이|가|도|\s역시|\s또한|의\s(?:속)?마음(?:은|이|도|에))/u;
const FEELING=/싶어\s?[하해]|그리워|그리움|마음이\s(?:있|남|커|깊|열)|미련|망설이|조심스러[워운]|후회|기다리고\s있|좋아하고\s있|호감|관심이\s(?:있|남)|생각하고\s있|마음의\s(?:거리|문)/u;
const UNSURE=/알\s수(?:는)?\s없|볼\s수(?:는)?\s없|아니에요|모르|단정|확인|보세요|동안|면(?=[\s,])|때(?=[\s,는])|[여아어해]도(?=[\s,])|\?$/u;
export const readsOtherMind=(line:string)=>{const plain=line.replace(/["“][^"”\n]*["”]/gu,'');return OTHER.test(plain)&&FEELING.test(plain)&&!UNSURE.test(plain);};
export function withoutMindReading(text:string):string{
 const lines=text.split(/(?<=[.!?])\s+/u),kept:string[]=[];let dropped=false;
 for(const line of lines){
  if(readsOtherMind(line)){dropped=true;continue;}
  kept.push(dropped?line.replace(/^(?:그러니|그래서|따라서|그러므로|그렇기에|그만큼)\s+/u,''):line);dropped=false;
 }
 return !kept.length||kept.length===lines.length?text:kept.join(' ');
}

/** 성향 자료 가운데 손님 글로 옮겨질 문장만 해요체로 바꾼다. 근거 표와 한계, 식별자는 그대로다. */
export const politeProfileFacts=<T extends {label:string;value:any}>(facts:T[]):T[]=>facts.map(fact=>fact.label!=='natalProfile'||!fact.value||typeof fact.value!=='object'?fact:{...fact,value:{...fact.value,
 ...(typeof fact.value.summary==='string'?{summary:yeoniPolite(fact.value.summary)}:{}),
 ...(Array.isArray(fact.value.paragraphs)?{paragraphs:fact.value.paragraphs.map((text:unknown)=>typeof text==='string'?yeoniPolite(text):text)}:{})}});
