/**
 * 갈림길의 길 성격 고르기 · 오행 행운 가이드 문구(12개 로케일).
 * 길 성격은 손님이 적은 말에서 먼저 짐작해 채우고, 손님이 확인·수정한다. 짐작이 안 되면 직접 고르게 한다.
 */
import type { LoadingLocale } from "@/constants/loadingMessages";
import type { DirectionKey, ElementKey, PathKind, PathStance } from "../_engine/types";

interface LuckyRow { place: string; time: string; color: string; person: string }
export interface PathCopy {
  areaLabel: string;
  stanceLabel: string;
  choose: string;
  stance: Record<PathStance, string>;
  samePath: string;
  basis: string;
  lucky: Record<ElementKey, LuckyRow>;
}

const lucky = (rows: [string, string, string, string][]): Record<ElementKey, LuckyRow> =>
  Object.fromEntries((["wood", "fire", "earth", "metal", "water"] as const).map((key, i) => [key, { place: rows[i][0], time: rows[i][1], color: rows[i][2], person: rows[i][3] }])) as Record<ElementKey, LuckyRow>;

const PATH_COPY: Record<LoadingLocale, PathCopy> = {
  ko: {
    areaLabel: "무엇에 관한 길인가요?", stanceLabel: "어떤 걸음인가요?", choose: "골라 주세요",
    stance: { move: "새로 나아가요", stay: "지금 자리를 지켜요" },
    samePath: "두 길의 성격이 같으면 사주가 둘을 가를 수 없어요. 한쪽을 다르게 골라 주세요.",
    basis: "이 점수가 나온 까닭",
    lucky: lucky([["동쪽, 나무가 많은 곳", "오전 5시 반~7시 반", "청록", "범띠·토끼띠"], ["남쪽, 볕이 잘 드는 곳", "오전 11시 반~오후 1시 반", "로즈", "뱀띠·말띠"], ["집 가까이, 흙을 밟는 곳", "오후 1시 반~3시 반", "크림", "소띠·용띠·양띠·개띠"], ["서쪽, 정돈된 높은 곳", "오후 3시 반~7시 반", "샴페인 골드", "원숭이띠·닭띠"], ["북쪽, 물가 근처", "밤 9시 반~11시 반", "딥 네이비", "쥐띠·돼지띠"]]),
  },
  en: {
    areaLabel: "What is this path about?", stanceLabel: "What kind of step is it?", choose: "Choose one",
    stance: { move: "Moving into something new", stay: "Holding where I am" },
    samePath: "When both paths are the same kind, your chart has nothing to tell them apart. Change one of them.",
    basis: "What moved this score",
    lucky: lucky([["East, among trees", "5:30–7:30am", "Teal", "Tiger · Rabbit year"], ["South, in the sun", "11:30am–1:30pm", "Rose", "Snake · Horse year"], ["Close to home, on the ground", "1:30–3:30pm", "Cream", "Ox · Dragon · Goat · Dog year"], ["West, somewhere high and tidy", "3:30–7:30pm", "Champagne gold", "Monkey · Rooster year"], ["North, near water", "9:30–11:30pm", "Deep navy", "Rat · Pig year"]]),
  },
  ja: {
    areaLabel: "何についての道ですか？", stanceLabel: "どんな一歩ですか？", choose: "選んでください",
    stance: { move: "新しく進む", stay: "今の場所を守る" },
    samePath: "二つの道の性質が同じだと、命式では分けられません。どちらかを選び直してください。",
    basis: "この点数になった理由",
    lucky: lucky([["東・木の多い場所", "午前5時半〜7時半", "ティール", "寅年・卯年"], ["南・日当たりのよい場所", "午前11時半〜午後1時半", "ローズ", "巳年・午年"], ["家の近く・土を踏める場所", "午後1時半〜3時半", "クリーム", "丑年・辰年・未年・戌年"], ["西・整った高い場所", "午後3時半〜7時半", "シャンパンゴールド", "申年・酉年"], ["北・水辺", "午後9時半〜11時半", "ディープネイビー", "子年・亥年"]]),
  },
  "zh-CN": {
    areaLabel: "这条路关于什么？", stanceLabel: "这是怎样的一步？", choose: "请选择",
    stance: { move: "向新方向走", stay: "守住现在的位置" },
    samePath: "两条路性质相同时，命盘无法区分。请改选其中一条。",
    basis: "这个分数的由来",
    lucky: lucky([["东边、树木多的地方", "早上5:30–7:30", "青绿", "属虎、属兔"], ["南边、阳光好的地方", "中午11:30–13:30", "玫瑰色", "属蛇、属马"], ["离家近、能踩到泥土的地方", "下午1:30–3:30", "奶油色", "属牛、属龙、属羊、属狗"], ["西边、整洁的高处", "下午3:30–7:30", "香槟金", "属猴、属鸡"], ["北边、水边", "晚上9:30–11:30", "深藏青", "属鼠、属猪"]]),
  },
  "zh-TW": {
    areaLabel: "這條路關於什麼？", stanceLabel: "這是怎樣的一步？", choose: "請選擇",
    stance: { move: "往新方向走", stay: "守住現在的位置" },
    samePath: "兩條路性質相同時，命盤無法區分。請改選其中一條。",
    basis: "這個分數的由來",
    lucky: lucky([["東邊、樹木多的地方", "早上5:30–7:30", "青綠", "屬虎、屬兔"], ["南邊、陽光好的地方", "中午11:30–13:30", "玫瑰色", "屬蛇、屬馬"], ["離家近、能踩到泥土的地方", "下午1:30–3:30", "奶油色", "屬牛、屬龍、屬羊、屬狗"], ["西邊、整潔的高處", "下午3:30–7:30", "香檳金", "屬猴、屬雞"], ["北邊、水邊", "晚上9:30–11:30", "深藏青", "屬鼠、屬豬"]]),
  },
  vi: {
    areaLabel: "Con đường này về điều gì?", stanceLabel: "Đây là bước đi thế nào?", choose: "Hãy chọn",
    stance: { move: "Tiến sang điều mới", stay: "Giữ vị trí hiện tại" },
    samePath: "Nếu hai con đường cùng loại, lá số không thể phân biệt. Hãy đổi một bên.",
    basis: "Vì sao có điểm này",
    lucky: lucky([["Phía đông, nơi nhiều cây", "5:30–7:30 sáng", "Xanh mòng két", "Tuổi Dần · Mão"], ["Phía nam, nơi nhiều nắng", "11:30–13:30", "Hồng", "Tuổi Tỵ · Ngọ"], ["Gần nhà, nơi chạm đất", "13:30–15:30", "Kem", "Tuổi Sửu · Thìn · Mùi · Tuất"], ["Phía tây, nơi cao và gọn", "15:30–19:30", "Vàng sâm panh", "Tuổi Thân · Dậu"], ["Phía bắc, gần nước", "21:30–23:30", "Xanh navy đậm", "Tuổi Tý · Hợi"]]),
  },
  hi: {
    areaLabel: "यह राह किस बारे में है?", stanceLabel: "यह कैसा कदम है?", choose: "चुनें",
    stance: { move: "नई ओर बढ़ना", stay: "अभी की जगह संभालना" },
    samePath: "दोनों राहें एक जैसी हों तो कुंडली उन्हें अलग नहीं कर सकती। एक को बदलें।",
    basis: "यह अंक क्यों आया",
    lucky: lucky([["पूर्व, पेड़ों के बीच", "सुबह 5:30–7:30", "टील", "बाघ · खरगोश वर्ष"], ["दक्षिण, धूप वाली जगह", "11:30–13:30", "गुलाबी", "साँप · घोड़ा वर्ष"], ["घर के पास, मिट्टी पर", "13:30–15:30", "क्रीम", "बैल · ड्रैगन · बकरी · कुत्ता वर्ष"], ["पश्चिम, ऊँची व्यवस्थित जगह", "15:30–19:30", "शैंपेन गोल्ड", "बंदर · मुर्गा वर्ष"], ["उत्तर, पानी के पास", "21:30–23:30", "गहरा नेवी", "चूहा · सूअर वर्ष"]]),
  },
  es: {
    areaLabel: "¿De qué trata este camino?", stanceLabel: "¿Qué clase de paso es?", choose: "Elige",
    stance: { move: "Avanzar hacia algo nuevo", stay: "Mantener mi lugar" },
    samePath: "Si los dos caminos son del mismo tipo, tu carta no puede distinguirlos. Cambia uno.",
    basis: "Qué movió esta puntuación",
    lucky: lucky([["Al este, entre árboles", "5:30–7:30", "Verde azulado", "Año del Tigre · Conejo"], ["Al sur, al sol", "11:30–13:30", "Rosa", "Año de la Serpiente · Caballo"], ["Cerca de casa, pisando tierra", "13:30–15:30", "Crema", "Año del Buey · Dragón · Cabra · Perro"], ["Al oeste, un lugar alto y ordenado", "15:30–19:30", "Dorado champán", "Año del Mono · Gallo"], ["Al norte, cerca del agua", "21:30–23:30", "Azul marino", "Año de la Rata · Cerdo"]]),
  },
  fr: {
    areaLabel: "De quoi parle ce chemin ?", stanceLabel: "Quel genre de pas est-ce ?", choose: "Choisissez",
    stance: { move: "Aller vers du nouveau", stay: "Garder ma place" },
    samePath: "Si les deux chemins sont du même genre, votre thème ne peut pas les départager. Changez-en un.",
    basis: "Ce qui a fait ce score",
    lucky: lucky([["À l'est, parmi les arbres", "5h30–7h30", "Bleu canard", "Année du Tigre · Lapin"], ["Au sud, au soleil", "11h30–13h30", "Rose", "Année du Serpent · Cheval"], ["Près de chez soi, les pieds sur terre", "13h30–15h30", "Crème", "Année du Bœuf · Dragon · Chèvre · Chien"], ["À l'ouest, un lieu haut et ordonné", "15h30–19h30", "Or champagne", "Année du Singe · Coq"], ["Au nord, près de l'eau", "21h30–23h30", "Bleu marine", "Année du Rat · Cochon"]]),
  },
  de: {
    areaLabel: "Worum geht es auf diesem Weg?", stanceLabel: "Was für ein Schritt ist es?", choose: "Bitte wählen",
    stance: { move: "Zu Neuem aufbrechen", stay: "Meinen Platz halten" },
    samePath: "Sind beide Wege gleicher Art, kann das Horoskop sie nicht trennen. Ändere einen.",
    basis: "Was diesen Wert bewegt hat",
    lucky: lucky([["Im Osten, unter Bäumen", "5:30–7:30", "Petrol", "Jahr des Tigers · Hasen"], ["Im Süden, in der Sonne", "11:30–13:30", "Rosé", "Jahr der Schlange · des Pferdes"], ["Nah am Zuhause, auf Erde", "13:30–15:30", "Creme", "Jahr des Büffels · Drachen · der Ziege · des Hundes"], ["Im Westen, hoch und geordnet", "15:30–19:30", "Champagnergold", "Jahr des Affen · Hahns"], ["Im Norden, am Wasser", "21:30–23:30", "Dunkelblau", "Jahr der Ratte · des Schweins"]]),
  },
  nl: {
    areaLabel: "Waar gaat dit pad over?", stanceLabel: "Wat voor stap is het?", choose: "Kies",
    stance: { move: "Iets nieuws ingaan", stay: "Mijn plek houden" },
    samePath: "Als beide paden van dezelfde soort zijn, kan je kaart ze niet onderscheiden. Wijzig er één.",
    basis: "Wat deze score bewoog",
    lucky: lucky([["Oosten, tussen bomen", "5:30–7:30", "Petrol", "Jaar van de Tijger · Haas"], ["Zuiden, in de zon", "11:30–13:30", "Roze", "Jaar van de Slang · het Paard"], ["Dicht bij huis, op aarde", "13:30–15:30", "Crème", "Jaar van de Os · Draak · Geit · Hond"], ["Westen, hoog en opgeruimd", "15:30–19:30", "Champagnegoud", "Jaar van de Aap · Haan"], ["Noorden, bij water", "21:30–23:30", "Donkerblauw", "Jaar van de Rat · het Varken"]]),
  },
  ms: {
    areaLabel: "Jalan ini tentang apa?", stanceLabel: "Langkah yang bagaimana?", choose: "Pilih satu",
    stance: { move: "Melangkah ke yang baharu", stay: "Mengekalkan tempat sekarang" },
    samePath: "Jika kedua-dua jalan sama jenis, carta anda tidak dapat membezakannya. Tukar salah satu.",
    basis: "Apa yang menggerakkan skor ini",
    lucky: lucky([["Timur, di kalangan pokok", "5:30–7:30 pagi", "Hijau kebiruan", "Tahun Harimau · Arnab"], ["Selatan, di bawah matahari", "11:30 pagi–1:30 tengah hari", "Ros", "Tahun Ular · Kuda"], ["Dekat rumah, di atas tanah", "1:30–3:30 petang", "Krim", "Tahun Lembu · Naga · Kambing · Anjing"], ["Barat, tempat tinggi dan kemas", "3:30–7:30 petang", "Emas champagne", "Tahun Monyet · Ayam"], ["Utara, dekat air", "9:30–11:30 malam", "Biru laut tua", "Tahun Tikus · Babi"]]),
  },
};

export function getPathCopy(locale: LoadingLocale): PathCopy {
  return PATH_COPY[locale] ?? PATH_COPY.en;
}

// 앞에 둔 규칙이 먼저 맞는다. 사랑·배움처럼 좁은 낱말을 일·돈보다 앞에 둔다.
const DIRECTION_WORDS: readonly [DirectionKey, RegExp][] = [
  ["love", /고백|연애|사귀|결혼|재회|이별|헤어|썸|소개팅|프러포즈|애인|남친|여친|confess|marry|marriage|dating|break ?up|propose|告白|結婚|恋|别れ|表白|结婚|分手|恋爱|戀愛/iu],
  ["study", /공부|시험|유학|대학|학원|자격증|진학|배우|수능|study|exam|school|college|degree|learn|勉強|試験|留学|进修|考试|考試|学习|學習|留學/iu],
  ["venture", /창업|사업|개업|독립|프리랜|도전|부업|start(?:ing)? (?:a|my) (?:business|company)|business|freelance|startup|起業|独立|创业|創業/iu],
  ["wealth", /투자|저축|대출|적금|주식|부동산|집을? ?사|매매|전세|월세|invest|saving|loan|buy a (?:house|home)|stock|投資|貯金|投资|存钱|存錢|买房|買房/iu],
  ["career", /이직|퇴사|취업|취직|회사|직장|승진|부서|입사|면접|change jobs|get a job|company|promotion|quit|career|job|転職|就職|会社|退職|换工作|換工作|公司|辞职|辭職|就业|就業/iu],
  ["health", /운동|다이어트|건강|병원|금연|금주|exercise|diet|health|workout|運動|健康|减肥|減肥/iu],
  ["rest", /휴식|쉬|여행|휴가|휴직|안식|rest|vacation|travel|take a break|休む|旅行|休息|休假/iu],
  ["relationship", /친구|동료|가족|부모|화해|절교|연락|모임|friend|family|reconcile|contact|友達|友人|家族|朋友|和解|家人/iu],
];
const STAY_WORDS = /남는|남기|남아|유지|지킨|지키|기다|그대로|참는|참고|버틴|버티|계속|미룬|미루|더 준비|지켜|stay|wait|keep|remain|prepare (?:a bit )?more|hold|残る|待つ|続け|準備|留下|等待|保持|继续|繼續|再准备|再準備/iu;

/** 적은 말에서 길의 성격을 짐작한다. 방향 낱말이 없으면 null — 손님이 직접 고른다. */
export function guessPathKind(text: string): { direction: DirectionKey | null; stance: PathStance | null } {
  const value = text.trim();
  if (!value) return { direction: null, stance: null };
  const direction = DIRECTION_WORDS.find(([, pattern]) => pattern.test(value))?.[0] ?? null;
  return { direction, stance: STAY_WORDS.test(value) ? "stay" : direction ? "move" : null };
}

export function readPathKind(raw: unknown): PathKind | null {
  const value = raw as Partial<PathKind> | null;
  const directions: DirectionKey[] = ["career", "venture", "study", "relationship", "love", "wealth", "health", "rest"];
  return value && directions.includes(value.direction as DirectionKey) && (value.stance === "move" || value.stance === "stay")
    ? { direction: value.direction as DirectionKey, stance: value.stance } : null;
}
