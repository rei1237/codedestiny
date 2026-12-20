import { episodeGuides } from './episode-guides.mjs';
import heukwol from './episodes/heukwol.mjs';
import loveSecret from './episodes/love-secret.mjs';
import newYear from './episodes/new-year.mjs';
import lifeBook from './episodes/life-book.mjs';
import tea from './episodes/tea.mjs';
import neo from './episodes/neo.mjs';
import codex from './episodes/codex.mjs';
import fusion from './episodes/fusion.mjs';
import ziwei from './episodes/ziwei.mjs';
import astrology from './episodes/astrology.mjs';
import vedic from './episodes/vedic.mjs';
import sukuyoCompat from './episodes/sukuyo-compat.mjs';
import legacyNaming from './episodes/legacy-naming.mjs';
import karma from './episodes/karma.mjs';
import basicSaju from './episodes/basic-saju.mjs';
import basicTarot from './episodes/basic-tarot.mjs';
import basicZiwei from './episodes/basic-ziwei.mjs';
import basicAstrology from './episodes/basic-astrology.mjs';
import basicVedic from './episodes/basic-vedic.mjs';
import basicSukuyo from './episodes/basic-sukuyo.mjs';
import neoEducation from './episodes/neo-education.mjs';
import yeoniBeauty from './episodes/yeoni-beauty.mjs';

// The old daily fortune reader still addresses its original artwork by position.
// These editions have independent art and selectable dialogue.
const editions = {
  'heukwol': heukwol,
  'love-secret': loveSecret,
  'new-year': newYear,
  'life-book': lifeBook,
  'tea': tea,
  'neo': neo,
  'codex': codex,
  'fusion': fusion,
  'ziwei': ziwei,
  'astrology': astrology,
  'vedic': vedic,
  'sukuyo-compat': sukuyoCompat,
  'legacy-naming': legacyNaming,
  'karma': karma,
  'basic-saju': basicSaju,
  'basic-tarot': basicTarot,
  'basic-ziwei': basicZiwei,
  'basic-astrology': basicAstrology,
  'basic-vedic': basicVedic,
  'basic-sukuyo': basicSukuyo,
  'neo-education': neoEducation,
  'yeoni-beauty': yeoniBeauty,
};

// 기본 운세 6편은 같은 경로에 그림을 다시 그려 넣었다. /images/* 는 엣지에서 7일+SWR 30일 캐시되므로
// 경로에 리비전을 붙여야 새 그림이 바로 나간다(2026-12-20 운영에서 옛 그림이 계속 나간 사고). 그림을 바꾸면 값을 올린다.
export const basicEpisodeArtRevision = '20261221a';

function episode(id, { name, title, summary, cover, scenes }) {
  const dir = '/images/master-episodes/' + id + '/';
  const rev = id.startsWith('basic-') ? '?v=' + basicEpisodeArtRevision : '';
  return {
    name, title, summary, ...episodeGuides[id],
    cover: { src: dir + 'cover.webp' + rev, alt: cover, w: 960, h: 1440 },
    cuts: scenes.map(([alt, ...lines], index) => ({
      src: dir + String(index + 1).padStart(2, '0') + '.webp' + rev,
      w: 600, h: 600, alt,
      lines: lines.map(([speaker, text]) => ({ speaker, text })),
    })),
  };
}

export const masterEpisodes = Object.fromEntries(
  Object.entries(editions).map(([id, script]) => [id, episode(id, script)]),
);
