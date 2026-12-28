#!/usr/bin/env node
// 둘러보기 카드와 고민 타일의 그림을 만든다. 새로 그리지 않고, 서비스에 이미 있는 그림에서 인물과 핵심 사물만 정사각으로 잘라 쓴다.
// 사용: node scripts/images/build-explore-art.mjs [id ...]   (id 를 주면 그 그림만 다시 만든다)
// 결과: public/images/explore/cards/<카드 id>-{320,640}.webp, public/images/explore/worries/<고민 id>-{168,240}.webp
//
// 고르는 기준: 한눈에 서비스가 보이게 캐릭터 한 명과 그 서비스의 사물이 함께 있는 그림. 담당 마스터가 있으면 그 얼굴만.
// 표의 값: [원본(public/ 아래, .webp 생략), 왼쪽/너비, 위/높이, 한 변/높이, 투명 원본의 바탕색, 밝기(어두운 원본만), 채도(회색에 가까운 원본만)]
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');
// 화풍이 달라도 한 벌로 보이도록 모든 그림에 똑같이 채도만 조금 낮춘다.
const SATURATION = .9;

const intro = 'images/service-introductions/';
const hero = 'images/feature-details/';
const muted = 'images/home/explore-v2/';
const scene = 'images/today/scenes/';
const quiz = 'images/psychotest/bmovie-v1/';
const cat = 'assets/yeongnyangi/';
const extra = 'fuctionassets/';
const episode = 'images/master-episodes/';
const poster = 'images/posters/';
const lotus = 'assets/moonlit-lotus/story-v1/';

export const CARD_ART = {
  'new-year-2027':[muted + 'new-year-2027-640', .25],
  'saju-reading':[intro + 'saju-reading-card', .17],
  'tarot-three':[muted + 'tarot-three-640', .17],
  'love-now':[muted + 'love-now-640', .22],
  'love-pattern':[muted + 'love-pattern-640', .17],
  compatibility:[intro + 'tea-saju-compat', .22, .1, .85],
  'life-golden-map':[intro + 'life-book-ai', .25],
  'year-caution':['images/consultation-webtoons/heukwol/03-720', 0, 0, .667, undefined, 1.15],
  'six-arts-fusion':['images/consultation-webtoons/fusion/08-720', .167],
  'neo-direct-strategy':[muted + 'neo-direct-strategy-640', .17],
  'baby-naming':['images/consultation-webtoons/covers/legacy-naming', .333],
  'fortune-chat':[intro + 'fortune-chat', .15],
  'tarot-love-relationship':[intro + 'tarot-love-relationship', .2, .02, .95],
  'tarot-reunion':[intro + 'tarot-reunion', .02],
  'tarot-mindscan':[intro + 'tarot-mindscan', .09, .08, .8],
  'nakshatra-compat':[hero + 'nakshatra-compat-hero-v2', .13],
  'destiny-compass':[episode + 'life-book/04', .1, .15, .85],
  'saju-sibyl':[intro + 'saju-sibyl', .17],
  'tarot-ijik':[poster + 'tarot-ijik-1024', .1, 0, .65],
  'karma-destiny-ai':['images/consultation-editorial/karma', .2],
  'saju-guardian':[intro + 'saju-guardian', .08],
  'tarot-year-fortune':[intro + 'tarot-year-fortune', .17],
  'tarot-celestial-harmony':[intro + 'tarot-celestial-harmony', .15],
  'nakshatra-muhurta':[poster + 'nakshatra-muhurta-1024', .06, .02, .56],
  saju:[intro + 'saju', .16, .1, .9],
  tarot:[scene + 'chibi-tarot', .18],
  ziwei:[muted + 'ziwei-640', .17],
  sukuyo:[muted + 'sukuyo-640', .3],
  vedic:['images/consultation-editorial/vedic', .17, .1, .85],
  astrology:[muted + 'astrology-640', .13],
  'human-design':[intro + 'human-design', .1],
  nakshatra:['images/sukuyo/sukuyo-moonlight-radar-v1', .26, .02, .95, undefined, 1.25],
  maya:[intro + 'maya', .25],
  'daily-fortune':['images/service-introductions/daily-fortune', 0.10, 0, 1],
  'palm-reading':[muted + 'palm-reading-640', .17],
  physiognomy:[muted + 'physiognomy-640', .17],
  dream:[scene + 'chibi-tarot-pause', .15],
  psychotest:[quiz + 'persona-960', .17],
  manse:[intro + 'manse', .22],
  'famous-saju':[intro + 'famous-saju', .1],
  'animal-destiny':[intro + 'animal-destiny', .1],
  'career-style':[lotus + 'cut-02-1024', .29],
  'kemet-oracle':[intro + 'kemet-oracle', .3],
  'ifa-oracle':[intro + 'ifa-oracle', .2],
  'juyuk-turtle':[intro + 'juyuk-turtle', .07],
  'neville-meditation':[hero + 'neville-meditation-hero-v2', .27, 0, 1, undefined, 1.2],
  'yoga-guru':[intro + 'yoga-guru', .2],
  'tarot-numerology':['images/today/yeoni-numerology', .3],
  'dream-psycho-analysis':[intro + 'dream-psycho-analysis', .17],
  'animal-totem':[intro + 'animal-totem', .18],
  'mbti-animal-compat':[intro + 'mbti-animal-compat', .15],
  'tarot-crystal-soul':[intro + 'tarot-crystal-soul', .13],
  'royal-tea-oracle':[intro + 'royal-tea-oracle-v3-960', .18, .05, .95],
  'geomancy-oracle':[intro + 'geomancy-oracle', .1],
  'stonehenge-runes':[intro + 'stonehenge-runes', .2, .08, .9],
  'nakshatra-ai':[intro + 'nakshatra-ai', .05, 0, .86],
  'nakshatra-vvip-codex':[intro + 'nakshatra-vvip-codex', .17],
  omikuji:[hero + 'omikuji-hero-v2', .02],
  'neo-consultation':[muted + 'neo-consultation-640', .15],
  'saju-fpti':[scene + 'chibi-saju', .17],
  'luck-sync-diary':['images/home/yeoni-diary-garden-v1', .42, .05, .86],
  music:[hero + 'music-hero-v2', .1],
  novel:[episode + 'tea/06'],
  // 삼재는 캐릭터가 나오는 그림이 없어, 전부터 있던 사물 포스터를 그대로 쓴다.
  samjae:['images/posters/samjae-1024'],
  'son-eomneun-nal':['images/moonlight-guide/card'],
  'tti-compat':[scene + 'chibi-animal', .1],
  hwatu:[intro + 'hwatu', .17],
  'sikojen-povailu':[intro + 'sikojen-povailu', .18, 0, .88],
  'fortune-fish':['assets/fortune-fish/fortune-fish-cover-v1', .15],
  'olympus-oracle':[hero + 'olympus-oracle-hero-v2', .28],
  'sukuyo-compatibility-ai':[intro + 'sukuyo-compatibility-ai', .25],
  'destiny-meeting-place':[episode + 'basic-sukuyo/07', .05, .25, .74],
  'destiny-bias':['images/destiny-bias/stage/hero-1536', .36, .05, .95],
  'life-fortune-ai':[muted + 'life-golden-map-640', .15],
  'ziwei-ai':[intro + 'ziwei-ai', .25],
  'astrology-ai':[hero + 'astrology-ai-hero-v3-yun', .32],
  'vedic-ai':[intro + 'vedic-ai', .15],
  'destiny-island':[intro + 'destiny-island', .17],
  'past-life-face':[cat + 'original/neo-mirror-grief', .12],
  'yeon-star-hug':[intro + 'yeon-star-hug', .17],
  'cosmic-soul-meditation':[hero + 'cosmic-soul-meditation-hero-v2', .17],
  'tarot-healing':[intro + 'tarot-healing', .17],
  'tarot-self-esteem':[episode + 'basic-tarot/05'],
  flower:['images/consultation/destiny-flower-editorial-v1-960', .33],
  'blood-type':[extra + '혈액형', .086, .3775, .3405],
  'tarot-prompt-maker':[intro + 'yeongnyangi-tarot', .2],
  'prompt-hub':[intro + 'yeongnyangi-question-v2-960', .23],
  'pet-saju':[intro + 'pet-saju', .15],
  'four-cut':[episode + 'yeoni-beauty/06'],
  'destiny-anatomy':['images/destiny-anatomy/moonlit-brain-v1-768', 0, 0, 1, '#4a3f73'],
  'teto-egen':[quiz + 'chihuahua-960', .17],
  dopamine:[quiz + 'dopamine-960', .25],
  't-test':[quiz + 'ttest-960', .2],
  'ai-prompt-card':[scene + 'chibi-tarot-rise', .1],
  'saju-lotto':[scene + 'chibi-number-steady', .15],
  'skill-tree':[hero + 'life-skill-tree-hero-v2', .22, 0, 1, undefined, 1.25],
  'season-rhythm':[extra + 'saju-season-rhythm', .4],
  'neo-education':[episode + 'new-year/04', 0, 0, 1, undefined, 1, 1.8],
  'yeoni-beauty':['images/yeoni-beauty/story-4'],
  'hwatu-life':['sudda/hwatu/1_1', 0, 0, .667],
  'moonlit-lotus':['assets/moonlit-lotus/entry-v2/yeoni-768', .07],
  'mini-games':['assets/destiny-poker/card-salon-v1', .335, .4, .54],
  recipes:['images/five-elements/recipe-entry-2d', .17],
  'entry-webtoon':['images/home/illustrated/moonlit-webtoon-shelf-640', .17],
  'yeoni-one-question':['images/moonlight-guide/2', .14, .02, .86],
  // 카드가 아니라 화면 아래 읽을거리 선반의 '길잡이' 그림.
  guides:[scene + 'chibi-welcome', .333],
};

// 72~110px 로 작게 보이는 고민 타일. 얼굴과 사물이 크게 보이는 그림만 쓴다.
export const WORRY_ART = {
  heart:[muted + 'love-now-640', .27, .1, .9],
  reunion:[muted + 'karma-destiny-ai-640', .17],
  compat:[muted + 'compatibility-640', .2, .05, .95],
  money:['assets/talismans/widget/wish-yeoni-wealth', .06, .206, .655],
  career:[lotus + 'cut-02-1024', .305, 0, .88],
  year:[muted + 'new-year-2027-640', .25],
  self:['images/fortune-chat/question/topic-self-320'],
  date:[muted + 'nakshatra-muhurta-320', .17],
};

// 처음 열 때 바로 받는 카드 세 장은 480px 까지만 만들어 첫 화면 그림을 150KB 안에 둔다(카드 한 칸은 PC 247px, 휴대폰 약 156px).
const FIRST_CARDS = new Set(['tarot-reunion', 'daily-fortune', 'destiny-anatomy']);

export const SETS = [
  { dir:'cards', art:CARD_ART, widths:[320, 640], quality:[66, 58] },
  { dir:'worries', art:WORRY_ART, widths:[168, 240], quality:[70, 60] },
];

async function build([source, x = 0, y = 0, size = 1, background = '#e9dfd3', brightness = 1, saturation = SATURATION], out, widths, quality, cap) {
  const image = sharp(join(pub, source + '.webp'));
  const { width, height, hasAlpha } = await image.metadata();
  const side = Math.round(Math.min(height * size, width));
  const square = image.extract({
    left:Math.min(Math.round(width * x), width - side), top:Math.min(Math.round(height * y), height - side), width:side, height:side,
  });
  const base = await (hasAlpha ? square.flatten({ background }) : square).modulate({ saturation, brightness }).png().toBuffer();
  // 잘라 낸 크기보다 키우지 않는다.
  for (const [index, target] of widths.entries()) {
    await sharp(base).resize({ width:Math.min(target, cap), withoutEnlargement:true })
      .webp({ quality:quality[index], effort:6 }).toFile(`${out}-${target}.webp`);
  }
  return side;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const only = process.argv.slice(2);
  for (const { dir, art, widths, quality } of SETS) {
    const out = join(pub, 'images', 'explore', dir);
    mkdirSync(out, { recursive:true });
    for (const [id, row] of Object.entries(art)) {
      if (only.length && !only.includes(id)) continue;
      const cap = dir === 'cards' && FIRST_CARDS.has(id) ? 480 : Infinity;
      const side = await build(row, join(out, id), widths, quality, cap);
      if (side < widths[1]) console.log(`${dir}/${id}: 원본이 작음 ${side}px`);
    }
  }
}
