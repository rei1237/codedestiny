"use client";
// 마스터 웹툰 v2 ★ 결정적 컷(계획 L). 표시 전용: 결제·생성·저장과 무관하고, 그림이 깨져도 결과 본문은 그대로 보이도록 경계 안에 둔다.
import { Component, type ReactNode } from 'react';
import CutReader from './CutReader';
import { MASTER_WEBTOON_KEY_CUTS, isMasterWebtoonEnabled } from '@/lib/brand/master-webtoon.mjs';

export type MasterKey = 'neo' | 'yeoni' | 'hanbi' | 'yun' | 'musung';
const LINES: Record<MasterKey, Record<string, { name: string; text: string }>> = {
  neo: {
    "ko": { name: "네오", text: "말씀하신 걸 한 칸 뒤로 물려 놓죠. 이렇게 보면 다음 수가 보입니다." },
    "en": { name: "Neo", text: "Let me set your words back one square. From here, the next move shows." },
    "ja": { name: "ネオ", text: "おっしゃったことを一マス下げて置きましょう。こうすれば次の一手が見えます。" },
    "zh-CN": { name: "尼奥", text: "把你说的话往后挪一格。这样看，下一步就清楚了。" },
    "zh-TW": { name: "尼奧", text: "把你說的話往後挪一格。這樣看，下一步就清楚了。" },
  },
  yeoni: {
    "ko": { name: "연이", text: "마음에 담아 둔 말, 여기 적어 두었어요. 천천히 펴 보세요." },
    "en": { name: "Yeoni", text: "I wrote down what your heart was holding. Open it slowly." },
    "ja": { name: "ヨニ", text: "心にしまっていた言葉、ここに書いておきました。ゆっくり開いてみてくださいね。" },
    "zh-CN": { name: "妍伊", text: "你心里藏着的话，我替你写在这里了。慢慢打开吧。" },
    "zh-TW": { name: "妍伊", text: "你心裡藏著的話，我替你寫在這裡了。慢慢打開吧。" },
  },
  hanbi: {
    "ko": { name: "서한비", text: "장부의 끝을 맞췄어요. 이 실 한 가닥은 손님 몫입니다." },
    "en": { name: "Seo Hanbi", text: "The ledger is balanced. This one thread is yours to keep." },
    "ja": { name: "ソ・ハンビ", text: "帳簿の帳尻は合いました。この糸一本はお客さまの分です。" },
    "zh-CN": { name: "徐韩妃", text: "账已经对清了。这一根线，是你的那一份。" },
    "zh-TW": { name: "徐韓妃", text: "帳已經對清了。這一根線，是你的那一份。" },
  },
  yun: {
    "ko": { name: "윤달", text: "달이 차오르기 시작했네요. 서두르지 않아도 때는 옵니다." },
    "en": { name: "Yundal", text: "The moon has begun to wax. The right time comes without hurrying." },
    "ja": { name: "ユンダル", text: "月が満ちはじめましたね。急がなくても、時は来ます。" },
    "zh-CN": { name: "闰月", text: "月亮开始盈满了。不必着急，时机自会到来。" },
    "zh-TW": { name: "閏月", text: "月亮開始盈滿了。不必著急，時機自會到來。" },
  },
  musung: {
    "ko": { name: "무성", text: "결론은 한 줄이면 충분해요. 회색에서 금빛까지, 한 칸씩 가면 됩니다." },
    "en": { name: "Museong", text: "One line is enough for the verdict. From grey to gold, one step at a time." },
    "ja": { name: "ムソン", text: "結論は一行で足ります。灰色から金色まで、一歩ずつ進めばいいんです。" },
    "zh-CN": { name: "武星", text: "结论一句话就够了。从灰色到金色，一步一步走就好。" },
    "zh-TW": { name: "武星", text: "結論一句話就夠了。從灰色到金色，一步一步走就好。" },
  },
};

class KeyCutBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { /* 그림 레이어 실패는 조용히 숨긴다 — 결과 본문이 우선이다. */ }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function MasterKeyCut({ master, locale = 'ko', tone = 'paper' }: { master: MasterKey; locale?: string; tone?: 'paper' | 'night' }) {
  const art = MASTER_WEBTOON_KEY_CUTS[master];
  if (!art || !isMasterWebtoonEnabled(master)) return null;
  const lines = LINES[master];
  const line = lines[locale] ?? lines[locale.split('-')[0]] ?? lines.en;
  return <KeyCutBoundary>
    <div data-master-key-cut={master}>
      <CutReader tone={tone} eager={0} label={line.name}
        cuts={[{ src: art.src, singleFile: true, widths: [art.w], fallback: art.w, w: art.w, h: art.h, alt: art.alt, kind: 'key', lines: [{ speaker: line.name, text: line.text, source: 'narrator' }] }]} />
    </div>
  </KeyCutBoundary>;
}
