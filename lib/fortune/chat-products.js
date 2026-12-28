// Shared identity only; prices and access remain server registry responsibilities.
export const CHAT_DOMAINS=Object.freeze(['saju','ziwei','sukuyo','vedic','astrology','tarot']);
export const CHAT_FEATURE_KEY = 'fortune-chat-consultation';
export const CHAT_QUESTION_FISH = Object.freeze(['mackerel','salmon','flounder','tuna']);
export const chatFishForDomain=domain=>CHAT_DOMAINS.includes(domain)?CHAT_QUESTION_FISH.filter(fish=>fish!=='tuna'||['saju','ziwei','vedic'].includes(domain)):[];
export const chatProductId=(domain,fish)=>CHAT_DOMAINS.includes(domain)&&(fish===undefined||chatFishForDomain(domain).includes(fish))?'chat_'+domain+(fish?'_'+fish:''):'';
export const CHAT_PRODUCT_IDS=Object.freeze(CHAT_DOMAINS.flatMap(domain=>[chatProductId(domain),...chatFishForDomain(domain).map(fish=>chatProductId(domain,fish))]));
export const chatQuestionFeatureKey = fish => 'fortune-chat-question-' + fish;
// 연이의 한 질문 상담. 등급 이름만 두고 장 수·이어 묻기는 ONE_QUESTION_PLANS, 가격은 결제 등록소가 정한다.
export const CHAT_ONE_QUESTION_PLANS = Object.freeze(['core','flow','deep']);
export const chatOneQuestionFeatureKey = plan => 'fortune-chat-one-question-' + plan;
export const CHAT_ONE_QUESTION_KEYS = Object.freeze(CHAT_ONE_QUESTION_PLANS.map(chatOneQuestionFeatureKey));
export const isChatOneQuestionKey = key => CHAT_ONE_QUESTION_KEYS.includes(key);
// 메일·보관함·옛 상담실이 같은 주소로 결과를 연다.
export const CHAT_ONE_QUESTION_PATH = '/fortune-chat/question/';
export const chatOneQuestionResultPath = id => CHAT_ONE_QUESTION_PATH + '?consultation=' + encodeURIComponent(id);
export const CHAT_FEATURE_KEYS = Object.freeze([CHAT_FEATURE_KEY, ...CHAT_QUESTION_FISH.map(chatQuestionFeatureKey), ...CHAT_ONE_QUESTION_KEYS]);
export const isChatFeatureKey = key => CHAT_FEATURE_KEYS.includes(key);
