import assert from 'node:assert/strict';
import test from 'node:test';
import { withoutDomainTerms } from '../../worker/lib/review-domain-terms.js';

test('only foreign terms are replaced in Korean prose, leaving particles and punctuation', () => {
  assert.equal(withoutDomainTerms('올해 甲子의 흐름과 달(The Moon)은?'), '올해  의 흐름과 달( )은?');
  assert.equal(withoutDomainTerms('AI가 본 MBTI는 INTJ입니다. PDF로'), ' 가 본  는  입니다.  로');
  assert.equal(withoutDomainTerms('달(Moon)과 사자자리(Leo)'), '달( )과 사자자리( )');
  assert.equal(withoutDomainTerms('한글과 숫자 123.'), '한글과 숫자 123.');
});

test('known terms by system, including each valid pillar and every minor arcana title', () => {
  for (const line of [
    '일간(日干)과 오행(五行), 목(木)과 금(金)',
    '甲木·正官·偏印·比肩·大運·子午沖', '紫微斗數와 命宮·財帛宮·三方四正·化祿',
    '本命宿(昴宿)·友衰·安壞·危成·栄親', 'ASC·MC와 North Node·Midheaven',
    '태양(Sun)과 달(Moon), 라후(Rahu)와 케투(Ketu)',
    'Lagna·Vimshottari Dasha·Rohini Nakshatra·Navamsa',
    'Human Design의 Manifesting Generator와 Sacral Authority',
    '제너레이터(Generator)와 프로젝터(Projector), Solar Plexus Center',
    'The High Priestess와 Wheel of Fortune, 힘(Strength)',
    'The Fool·The Sun·The Star·The World·The Moon',
    'AI MBTI PDF ENFJ ENFP ENTJ ENTP ESFJ ESFP ESTJ ESTP INFJ INFP INTJ INTP ISFJ ISFP ISTJ ISTP',
  ]) {
    assert.doesNotMatch(withoutDomainTerms(line), /[A-Za-z\p{Script=Han}]/u, line);
  }
  const cycle = '甲子 乙丑 丙寅 丁卯 戊辰 己巳 庚午 辛未 壬申 癸酉 甲戌 乙亥 丙子 丁丑 戊寅 己卯 庚辰 辛巳 壬午 癸未 ' +
    '甲申 乙酉 丙戌 丁亥 戊子 己丑 庚寅 辛卯 壬辰 癸巳 甲午 乙未 丙申 丁酉 戊戌 己亥 庚子 辛丑 壬寅 癸卯 ' +
    '甲辰 乙巳 丙午 丁未 戊申 己酉 庚戌 辛亥 壬子 癸丑 甲寅 乙卯 丙辰 丁巳 戊午 己未 庚申 辛酉 壬戌 癸亥';
  assert.equal(withoutDomainTerms(cycle).trim(), '');
  for (const suit of ['Cups', 'Swords', 'Wands', 'Pentacles']) {
    for (const rank of 'Ace Two Three Four Five Six Seven Eight Nine Ten Page Knight Queen King'.split(' ')) {
      assert.equal(withoutDomainTerms(rank + ' of ' + suit), ' ');
    }
  }
});

test('unknown scripts, names, partial matches, IDs and handles remain inspectable', () => {
  for (const line of [
    'Moon', 'Sun', 'Leo', 'Justice', 'Star', 'Will', 'King', 'Rohini', 'Rahu', 'Generator', 'Head', 'Gate',
    '金', '金正印', '朴甲子', '甲丑', '甲木金', '홍AI', 'AI홍', '홍AI는', '달(Leo)', '사자자리(Moon)',
    'The Moonlight', 'the moon', 'The Moon님', 'AI 씨', '계정은 MBTI', '닉네임 AI', 'ID: PDF',
    '@AI', '#AI', 'AI.ENTP', 'AI-ENTP', 'AI_PDF', 'AI+PDF', 'AI@PDF', 'AI/MBTI', 'AI42', '123AI',
    'AI\u200d', '\u200bAI', 'AI\u0301', 'ＡＩ', 'ÆAI', 'AIβ', 'AIテスト', 'The Moon아이디',
    'Knight of Cash', 'Ace of Cups2', 'AI가짜', '사주(日干名)', '누군가(Moon)',
  ]) assert.equal(withoutDomainTerms(line), line, line);
  assert.equal(withoutDomainTerms('The Star와 Unknown'), ' 와 Unknown');
});
