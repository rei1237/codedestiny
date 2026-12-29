// 정본만 읽는다. 내보낸 작업실 사본과 서비스 산출물은 수정하지 않는다.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import * as rules from './lib/novel-story-rules.mjs';

const quote = ({ id, s, t }) => ({ id, speaker: s, text: t });
const ends = list => list.length > 1 ? [list[0], list.at(-1)] : list;

// 발화의 어미만으로 결심을 추정하지 않는다. 지문은 주어와 행동이 한 문장 안에 있을 때만 인물을 붙인다.
const actionVerb = /건넸|내밀었|잡았|던졌|뛰어들었|내달렸|눌렀|막아섰|감쌌|돌려줬|내려놓았|밀어냈|넘겼|잘랐|끊었|찢었|골랐|선택했|포기했|(?:을|를) 댔다/;
const block = /안 (?:열리|열려|나와|나오)|갇혀|막혀|무너지고|못 (?:가|나가|돌아|열|움직)/;
const consequence = /열렸|닫혔|사라졌|멈췄|돌아왔|풀렸|바뀌었|끊어졌|터졌|깨어났/;
const stateChange = /→|완료|해제|취소|성공|실패|중단|소멸|획득/;

function actorNames(cast) {
  // 긴 이름부터 찾아 '거울 연이'가 '연이'로도 잡히지 않게 한다.
  return Object.entries(cast).flatMap(([key, [names]]) => names.split('·').map(name => [name, key]))
    .sort(([a], [b]) => b.length - a.length);
}

function actingSpeaker(text, names) {
  for (const sentence of text.replace(/“[^”]*”/gu, ' ').split(/[.!?…]+/u)) {
    if (!actionVerb.test(sentence)) continue;
    for (const [name, key] of names) {
      const pos = sentence.indexOf(name);
      if (pos < 0 || (pos && !/\s/u.test(sentence[pos - 1]))) continue;
      const rest = sentence.slice(pos + name.length);
      if (/^[은는이가]\s/u.test(rest) && actionVerb.test(rest)) return key;
    }
  }
}

// 최대 앞 세 장면, 뒤 두 장면만 읽는다. 배경이나 독자 선택지가 바뀌면 한 묶음으로 잇지 않는다.
function reviewDecisions(beats, pacing, names) {
  const windows = [];
  let obstacle = -1;
  for (const [i, b] of beats.entries()) {
    if (b.bg || b.choice) obstacle = -1;
    const action = b.s === 'n' && actingSpeaker(b.t, names);
    const intent = b.s !== 'sys' && pacing.choice.test(b.t) &&
      !/(?:힘들|좋|무겁|맛있|맛없|쫄깃하|모르|아프)겠다[.!]/u.test(b.t);
    if (!b.choice && (action || intent)) {
      const actor = action || (b.s === 'n' ? null : b.s);
      const before = obstacle >= 0 && i - obstacle <= 3 ? obstacle : -1;
      const tail = [];
      for (const next of beats.slice(i + 1, i + 3)) {
        if (next.bg || next.choice) break;
        tail.push(next);
      }
      const change = tail.find(line => line.s === 'sys' ? stateChange.test(line.t) :
        line.s === 'n' && consequence.test(line.t));
      const response = tail.find(line => !['n', 'sys', actor].includes(line.s));
      const reply = response && tail[0] === response && tail[1]?.s === actor ? tail[1] : null;
      windows.push({
        actor, kind: action ? '행동' : '의사 표현',
        obstacle: before < 0 ? null : quote(beats[before]),
        leadIn: before < 0 ? [] : beats.slice(before + 1, i).map(quote),
        choice: quote(b), after: tail.length ? quote(tail[0]) : null,
        change: change ? quote(change) : null, response: response ? quote(response) : null,
        reply: reply ? quote(reply) : null,
      });
    }
    if (!b.choice && (pacing.obstacle.test(b.t) || block.test(b.t))) obstacle = i;
  }
  // 숫자로 중요도를 매기지 않는다. 막힌 일에 직접 손을 대고 결과까지 보이는 대목을 먼저 읽는다.
  const paired = windows.filter(w => w.obstacle);
  const actions = paired.filter(w => w.kind === '행동');
  const primary = actions.find(w => w.change) ?? actions.find(w => w.response) ??
    paired.find(w => w.change || w.response) ?? paired[0] ??
    windows.find(w => w.kind === '행동' && w.change) ?? windows.find(w => w.kind === '의사 표현') ?? windows[0];
  return primary ? [primary, ...paired.filter(w => w !== primary)] : [];
}

function reviewEpisode({ no, title, beats }, following, pacing, names) {
  const seen = new Map();
  const phrases = [];
  const silences = [];
  // 짧은 독백·대사·효과음은 제외한다. 지문 안에서 장단이 단조로운 곳만 재독 후보로 둔다.
  const fragments = [];
  let quiet = 0;
  for (const [i, b] of beats.entries()) {
    if (b.s === 'n') {
      const sentences = b.t.split(/[.!?…]+(?:\s+|$)/u).filter(Boolean);
      if (sentences.some((_, j) => j >= 3 && sentences.slice(j - 3, j + 1).every(s => s.trim().split(/\s+/u).length <= 4))) {
        fragments.push(quote(b));
      }
    }
    quiet = b.s === 'sys' || b.s === 'n' ? quiet + 1 : 0;
    if (quiet >= 5 && !['n', 'sys'].includes(beats[i + 1]?.s)) {
      silences.push({ length: quiet, from: quote(beats[i + 1 - quiet]), to: quote(b) });
    }
    // 같은 설명이 가까이 되풀이될 때만 묶는다. 같은 두 장면의 겹치는 구절은 한 번만 센다.
    if (b.s === 'sys' || b.t.length < 18) continue;
    const words = b.t.replace(/\p{P}/gu, '').trim().split(/\s+/);
    const paired = new Set();
    for (let j = 0; j + 3 <= words.length; j++) {
      const phrase = words.slice(j, j + 3).join(' ');
      if (phrase.length < 9) continue;
      const prev = seen.get(phrase);
      seen.set(phrase, i);
      if (prev === undefined || i === prev || i - prev > 12 || paired.has(prev)) continue;
      const a = beats[prev];
      if (a.s !== b.s && a.s !== 'n' && b.s !== 'n') continue;
      paired.add(prev);
      phrases.push({ phrase, from: quote(a), to: quote(b) });
    }
  }
  const decisions = reviewDecisions(beats, pacing, names);
  const [primary] = decisions;
  const obstacle = !primary && beats.find(b => pacing.obstacle.test(b.t) || block.test(b.t));
  const last = beats.at(-1);
  const hook = !following.length ? '결말' : following.length > 1 ? '분기' :
    pacing.hooks.find(([, re]) => re.test(last.t))?.[0] ?? '여운 확인';
  return {
    no, title, phrases, silences, fragments, hook, opening: quote(beats[0]), ending: quote(last),
    obstacle: primary?.obstacle ?? (obstacle ? quote(obstacle) : null),
    choice: primary?.choice ?? null, after: primary?.after ?? null, decisions,
    next: following.map(ep => quote(ep.beats[0])),
  };
}

export function reviewStory(source, { cast, conflicts, threads, pacing = rules.pacing, castGuards = rules.castGuards } = rules) {
  const byId = new Map();
  const issues = [];
  const dialogue = new Map();
  const repeated = new Map();
  const narration = [];
  if (!Array.isArray(source?.episodes) || !source.episodes.length) throw Error('회차가 없습니다.');
  for (const ep of source.episodes) {
    if (!Array.isArray(ep.beats) || !ep.beats.length) throw Error(`${ep.no}에 장면이 없습니다.`);
    for (const beat of ep.beats) {
      const { id, s, t } = beat;
      if (typeof id !== 'string' || !id || !s || typeof t !== 'string' || !t.trim()) {
        throw Error(`${ep.no} ${id ?? ''}의 장면 ID, 화자 또는 본문이 비었습니다.`);
      }
      if (byId.has(id)) throw Error(`중복 장면 ID ${id}`);
      byId.set(id, { beat, order: byId.size });
      for (const [range, forbidden, why] of castGuards) {
        if (!range.test(id)) continue;
        const slot = ['l', 'c', 'r'].find(key => beat[key]?.who === forbidden);
        if (s === forbidden || slot) {
          issues.push({ type: 'cast', why, ...quote(beat), portrait: slot ? forbidden : undefined, slot });
        }
      }
      for (const [why, pattern, who] of conflicts) {
        if ((!who || who.test(s)) && pattern.test(t)) issues.push({ type: 'conflict', why, ...quote(beat) });
      }
      if (s === 'n') narration.push(beat);
      if (s === 'n' || s === 'sys') continue;
      if (!dialogue.has(s)) dialogue.set(s, []);
      dialogue.get(s).push(beat);
      const line = t.normalize('NFC').replace(/[\p{P}\s]/gu, '');
      if (line.length < 7) continue;
      if (!repeated.has(line)) repeated.set(line, []);
      repeated.get(line).push(quote(beat));
    }
  }

  const arcs = threads.map(([key, title, steps]) => {
    let last = -1;
    const scenes = steps.map(([id, cue, speaker]) => {
      const entry = byId.get(id);
      if (!entry) {
        issues.push({ type: 'missing', id, why: `${key} 장면 누락` });
        return { id };
      }
      const { beat, order } = entry;
      if (order <= last) issues.push({ type: 'order', why: `${key} 순서 역전`, ...quote(beat) });
      if (!cue.test(beat.t) || (speaker && speaker !== beat.s)) {
        issues.push({ type: 'cue', why: `${key} 단서 또는 화자 변경`, ...quote(beat) });
      }
      last = order;
      return quote(beat);
    });
    return { key, title, scenes };
  });
  const characters = [...dialogue].map(([speaker, lines]) => {
    const [name, voice, action] = cast[speaker] ?? [speaker];
    const cues = lines.filter(b => voice?.test(b.t));
    const actions = narration.filter(b => action?.test(b.t));
    return {
      speaker, name, lines: lines.length, voiceHits: cues.length, actionHits: actions.length,
      voice: (cues.length ? cues : ends(lines)).map(quote),
      actions: actions.map(quote),
    };
  });
  const echoes = [...repeated.values()].filter(group => group.length > 1);
  const byNo = new Map(source.episodes.map(ep => [ep.no, ep]));
  const names = actorNames(cast);
  const chapters = source.episodes.map((ep, i) => {
    const following = pacing.next[ep.no]?.map(key => byNo.get(key)) ?? [source.episodes[i + 1]];
    return reviewEpisode(ep, following.filter(Boolean), pacing, names);
  });
  return { episodes: source.episodes.length, beats: byId.size, issues, arcs, characters, echoes, chapters };
}

// 지문을 짧게 사이에 둔 문답은 함께 읽고, 제삼자의 대사나 장면 전환을 건너뛰지 않는다.
export function readExchanges(source, pair, cast = rules.cast) {
  const keys = pair.split(',').map(part => {
    const name = part.trim();
    return Object.keys(cast).find(key => key === name || cast[key][0].split('·').includes(name));
  });
  if (keys.length !== 2 || !keys.every(Boolean) || keys[0] === keys[1]) {
    throw Error('서로 다른 두 화자를 지정하세요. 예) --pair moka,mu');
  }
  const groups = [];
  for (const ep of source.episodes) {
    let start = -1, last = -1, voices = new Set();
    const flush = () => {
      if (voices.size === 2) groups.push({ no: ep.no, title: ep.title, lines: ep.beats.slice(start, last + 1).map(quote) });
      start = last = -1;
      voices = new Set();
    };
    for (const [i, b] of ep.beats.entries()) {
      if (b.bg || b.choice || i - last > 3 || (b.s !== 'n' && !keys.includes(b.s))) flush();
      if (!keys.includes(b.s)) continue;
      if (start < 0) start = i;
      last = i;
      voices.add(b.s);
    }
    flush();
  }
  return groups;
}

export function formatExchanges(source, pair) {
  const groups = readExchanges(source, pair);
  const lines = ['# 두 사람의 대화 · ' + pair + ' · ' + groups.length + '곳',
    '이름을 가리고 먼저 읽는다. 누가 대화를 이끄는가? 처음과 끝에서 같은 말을 다른 뜻으로 쓰는가?'];
  for (const group of groups) {
    lines.push('\n## ' + group.no + ' ' + group.title);
    for (const b of group.lines) lines.push((b.speaker === 'n' ? '  ' : '“') + b.text + (b.speaker === 'n' ? '' : '”'));
    lines.push('\n화자 확인 · ' + group.lines.map(b => b.id + ' ' + b.speaker).join(' / '));
  }
  return lines.join('\n');
}

export function formatReview(result, { episode, character } = {}) {
  const { episodes, beats, issues, arcs, characters, echoes } = result;
  const scene = ({ id, text, speaker }) => text ? `${id} [${speaker}] ${text}` : id;
  if (character) {
    const p = characters.find(item => item.speaker === character || item.name === character);
    if (!p) throw Error(`인물을 찾을 수 없습니다. ${character}`);
    return [
      `# ${p.name} · 대사 ${p.lines}개`,
      '인물 이름을 가려도 누구의 대사인지 알 수 있는가? 같은 버릇이 긴장할 때와 마음을 열 때 어떻게 달라지는가?',
      `\n## ${p.voiceHits ? '말투 단서' : '처음과 마지막 대사'}`,
      ...p.voice.map(b => `- ${scene(b)}`),
      '\n## 행동 후보', '직접 한 선택이 다음 장면에서 어떤 변화를 일으키는지 확인한다.',
      ...p.actions.map(b => `- ${scene(b)}`),
    ].join('\n');
  }
  if (episode) {
    const chapter = result.chapters.find(c => c.no === episode);
    if (!chapter) throw Error(`회차를 찾을 수 없습니다. ${episode}`);
    const { no, title, opening, obstacle, choice, after, ending, hook, next, silences, phrases } = chapter;
    const [main, ...others] = chapter.decisions ?? [];
    const actor = d => characters.find(p => p.speaker === d.actor)?.name ?? d.actor ?? '주체 확인';
    const reactions = d => {
      const lines = [];
      for (const b of [d.after, d.change, d.response, d.reply]) {
        if (!b || lines.some(item => item.id === b.id)) continue;
        const label = b.id === d.change?.id ? '변화 후보' : b.id === d.response?.id ? '다른 인물의 반응' :
          b.id === d.reply?.id ? '이어진 대답' : '바로 다음 장면';
        lines.push({ id: b.id, text: `- ${label} · ${scene(b)}` });
      }
      return lines.map(line => line.text);
    };
    return [
      `# ${no} ${title}`, `- 시작 · ${scene(opening)}`,
      `- 갈등 후보 · ${obstacle ? scene(obstacle) : '인물이 하려는 일을 무엇이 막는가?'}`,
      ...(main?.leadIn ?? []).map(b => `- 선택 직전 · ${scene(b)}`),
      `- 선택 후보 · ${choice ? scene(choice) : '상황을 바꾼 인물의 말이나 행동이 보이는가?'}`,
      ...(main ? [`- ${main.kind} · ${actor(main)}`, ...reactions(main)] : after ? [`- 바로 다음 장면 · ${scene(after)}`] : []),
      ...others.flatMap(d => [
        `\n다른 선택 후보 · ${actor(d)}의 ${d.kind}`,
        `- 갈등 · ${scene(d.obstacle)}`, ...d.leadIn.map(b => `- 선택 직전 · ${scene(b)}`),
        `- 선택 · ${scene(d.choice)}`, ...reactions(d),
      ]),
      ...(main ? ['앞 세 장면과 뒤 두 장면 안에서 고른 후보입니다. 인물의 선택으로 달라진 것이 무엇인지 확인하세요.'] : []),
      `- 말미 (${hook}) · ${scene(ending)}`,
      ...next.map(b => `- 다음 화 첫 장면 · ${scene(b)}`),
      next.length ? '끝에서 생긴 질문이 다음 화에서도 이어지는가?' : '인물이 처음 원했던 것과 마지막 선택이 어떻게 달라졌는가?',
      ...chapter.fragments.map(b => `\n짧은 지문이 잇따른다. 장면에 필요한 박자인가, 사건을 토막 내 나열했는가?\n- ${scene(b)}`),
      ...silences.map(g => `\n대사 없이 ${g.length}장면이 이어진다. 침묵이 긴장을 살리는가?\n- ${scene(g.from)}\n- ${scene(g.to)}`),
      ...phrases.map(p => `\n반복 구절 ‘${p.phrase}’ · 두 번째 장면에서 새로 알게 되는 것은?\n- ${scene(p.from)}\n- ${scene(p.to)}`),
    ].join('\n');
  }
  const lines = [
    `# 스토리 메이트 원고 검토 · ${episodes}화 · ${beats}장면`,
    `\n## 설정과 단서 대조 · ${issues.length}건`,
    ...issues.map(item => `- ${item.why} — ${scene(item)}`),
    '\n## 복선의 시작과 회수',
    '마지막 장면이 앞선 선택의 결과로 읽히는지 대조한다.',
  ];
  for (const { key, title, scenes } of arcs) {
    lines.push(`\n### ${key} · ${title}`, ...scenes.map(b => `- ${scene(b)}`));
  }
  lines.push('\n## 인물의 목소리와 행동', '첫 단서와 마지막 단서를 읽고 말버릇이 인물의 선택으로 이어지는지 확인한다.');
  for (const person of characters) {
    lines.push(`\n### ${person.name} · 대사 ${person.lines}개 · 말투 단서 ${person.voiceHits}개 · 행동 후보 ${person.actionHits}개`,
      ...ends(person.voice).map(b => `- ${person.voiceHits ? '말투' : '대사'} · ${scene(b)}`),
      ...ends(person.actions).map(b => `- 행동 · ${scene(b)}`));
  }
  lines.push(`\n## 반복 대사 · ${echoes.length}묶음`, '인물끼리 말을 주고받은 경우와 분기별 변주는 남겨 두고, 같은 상황에서 같은 뜻으로 반복한 대사를 검토한다.');
  for (const group of echoes) {
    lines.push(`- ${group[0].text} — ${group.map(b => `${b.id} [${b.speaker}]`).join(', ')}`);
  }
  lines.push('\n## 회차별로 다시 읽을 곳', '단어로 찾은 후보이며 오류 판정에 쓰지 않는다. --episode EP.31처럼 회차를 지정하면 전후 장면을 함께 볼 수 있다.');
  for (const c of result.chapters) {
    const decision = c.decisions?.[0];
    const hints = [
      ...(decision?.obstacle ? [`${decision.kind}(${decision.actor ?? '주체 확인'}) · ${decision.obstacle.id} → ${decision.choice.id}` +
        (decision.change || decision.response ? ` → ${(decision.change ?? decision.response).id}` : '')] : []),
      ...c.fragments.map(b => `연속 단문(${b.id})`),
      ...c.silences.map(g => `대사 공백 ${g.length}장면(${g.from.id}~${g.to.id})`),
      ...c.phrases.map(p => `반복 ‘${p.phrase}’(${p.from.id}·${p.to.id})`),
    ];
    if (hints.length) lines.push(`- ${c.no} · ${hints.join(' / ')}`);
  }
  return lines.join('\n');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { values } = parseArgs({ options: {
    source: { type: 'string' }, pair: { type: 'string' }, episode: { type: 'string' }, character: { type: 'string' },
    json: { type: 'boolean' }, check: { type: 'boolean' },
  } });
  const input = values.source === '-' ? 0 : values.source ?? new URL('../content/novel/episodes.source.json', import.meta.url);
  const draft = JSON.parse(readFileSync(input, 'utf8'));
  const result = reviewStory(draft);
  if ([values.episode, values.character, values.json, values.pair].filter(Boolean).length > 1) {
    throw Error('--episode, --character, --pair, --json은 따로 사용하세요.');
  }
  console.log(values.json ? JSON.stringify(result, null, 2) : values.pair ? formatExchanges(draft, values.pair) : formatReview(result, values));
  if (values.check && result.issues.length) process.exitCode = 1;
}
