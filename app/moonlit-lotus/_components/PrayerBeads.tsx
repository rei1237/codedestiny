'use client';

import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {Vibrate, Volume2, VolumeX} from 'lucide-react';
import {browserStorage, readPreference} from '../_audio/music-preference';
import {scopeWritable} from '../_lib/private-store';
import {beadKey, dragFraction, goals, restoreStrand, turnBead, type Strand} from '../_lib/bead-session';
import {markVisit} from './VisitLotus';
import LotusBloom from './LotusBloom';
import Sandalwood from './Sandalwood';
import styles from './PrayerBeads.module.css';

type Props = {scope: string; onComplete: () => void};
type Drag = {pointer: number; startY: number; width: number; direction: number};

// A short, damped wooden knock. Each partial ends within 85 ms.
function knock(context: AudioContext, step: number, volume: number) {
  if (context.state === 'suspended') void context.resume().catch(() => {});
  const now = context.currentTime;
  for (const [frequency, gain, decay] of [[640,.38,.085], [1080,.23,.046], [2310,.12,.018]]) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.frequency.value = frequency * (1 + (step % 3) * .022);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(gain * volume, now + .002);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + decay);
    oscillator.connect(envelope).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + decay);
  }
}

export default function PrayerBeads(props: Props) {
  return <Beads key={props.scope} {...props}/>;
}

function Beads({scope, onComplete}: Props) {
  const key = beadKey(scope);
  const [strand, setStrand] = useState(() => restoreStrand(null));
  const latest = useRef(strand);
  const [unsaved, setUnsaved] = useState(false);
  const [haptics, setHaptics] = useState(false);
  const [soundAvailable, setSoundAvailable] = useState(false);
  const drag = useRef<Drag | null>(null);
  const ring = useRef<SVGGElement>(null);
  const angle = useRef(0);
  const audio = useRef<AudioContext>();
  const {goal, counts} = strand;
  const count = counts[goal];
  const complete = count === goal;

  useEffect(() => {
    const load = () => {
      try {
        const storage = browserStorage();
        setUnsaved(!storage);
        latest.current = restoreStrand(storage?.getItem(key) ?? null);
        setStrand(latest.current);
      } catch { setUnsaved(true); }
    };
    const sync = (event: StorageEvent) => { if (!event.key || event.key === key) load(); };
    load();
    setHaptics(typeof navigator.vibrate === 'function');
    const preference = readPreference(browserStorage(), [], '');
    setSoundAvailable(typeof AudioContext === 'function' && !preference.muted && preference.volume > 0 && preference.sfx);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      void audio.current?.close().catch(() => {});
      audio.current = undefined;
    };
  }, [key]);

  function save(next: Strand) {
    latest.current = next;
    setStrand(next);
    try {
      const storage = browserStorage();
      if (!storage || !scopeWritable(scope)) { setUnsaved(true); return; }
      storage.setItem(key, JSON.stringify(next));
      setUnsaved(false);
    } catch { setUnsaved(true); }
  }

  function position(preview = 0) {
    const group = ring.current;
    if (!group) return;
    group.dataset.pulling = String(!!drag.current);
    group.style.transform = 'rotate(' + (angle.current + preview * 20) + 'deg)';
  }

  function advance(direction = 1) {
    const next = turnBead(latest.current);
    if (next === latest.current || drag.current) return;
    save(next);
    angle.current += direction * 20;
    position();
    const step = next.counts[next.goal];
    if (!unsaved) markVisit(scope);
    if (soundAvailable && next.sound) {
      const pref = readPreference(browserStorage(), [], '');
      if (pref.sfx && !pref.muted && pref.volume > 0) {
        try { knock(audio.current ??= new AudioContext(), step, pref.volume); }
        catch { setSoundAvailable(false); }
      }
    }
    if (haptics && next.vibration) {
      try { navigator.vibrate(12); } catch { setHaptics(false); }
    }
    if (step === next.goal) onComplete();
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current || complete) return;
    const {width, left} = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {pointer: event.pointerId, startY: event.clientY, width, direction: event.clientX < left + width / 2 ? -1 : 1};
    position();
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const pull = drag.current;
    if (!pull || pull.pointer !== event.pointerId) return;
    const amount = dragFraction(event.clientY - pull.startY, pull.width);
    if (amount === 1) {
      drag.current = null;
      advance(pull.direction);
    } else {
      position(pull.direction * amount);
    }
  }

  function cancel(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    position();
  }

  return <section className={styles.beads} aria-label="염주 굴리기">
    <div className={styles.goals} role="group" aria-label="염주 알 수">
      {goals.map(value => <button type="button" key={value} aria-pressed={goal === value}
        onClick={() => save({...latest.current, goal: value})}>{value}알</button>)}
    </div>
    <p className={styles.hint} role="status">{complete ? '한 바퀴를 마쳤어요. 숨을 천천히 내쉬어요.' : '염주를 아래로 한 알씩 당겨 보세요.'}</p>
    <div className={styles.stage} data-finished={complete}
      onPointerDown={start} onPointerMove={move} onPointerUp={event => { move(event); cancel(event); }}
      onPointerCancel={cancel} onLostPointerCapture={cancel}>
      <Sandalwood ring={ring}/>
      <div className={styles.center}>
        <LotusBloom lit={Math.floor(7 * count / goal)}/>
        <output aria-label="넘긴 염주" aria-atomic="true"><b>{count}</b> / {goal}알</output>
      </div>
    </div>
    <button className={styles.next} type="button" onKeyDown={event => { if (event.repeat) event.preventDefault(); }}
      onClick={() => complete ? save({...strand, counts: {...counts, [goal]: 0}}) : advance()}>
      {complete ? '한 바퀴 더 시작하기' : '한 알 넘기기'}
    </button>
    <div className={styles.options}>
      {soundAvailable && <button type="button" aria-pressed={strand.sound} onClick={() => save({...strand, sound: !strand.sound})}>
        {strand.sound ? <Volume2 size={19} aria-hidden/> : <VolumeX size={19} aria-hidden/>} 나무 소리
      </button>}
      {haptics && <button type="button" aria-pressed={strand.vibration} onClick={() => save({...strand, vibration: !strand.vibration})}>
        <Vibrate size={19} aria-hidden/> 진동
      </button>}
    </div>
    {unsaved && <p role="status">지금은 진행 횟수를 저장할 수 없어요. 브라우저의 저장 설정을 확인해 주세요.</p>}
  </section>;
}
