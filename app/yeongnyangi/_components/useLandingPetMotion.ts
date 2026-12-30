'use client';

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { MASTER_MOTION_ENABLED } from '@/lib/master-motion/flags.mjs';
import { useSpritePlaybackGate } from '@/src/hooks/useSpritePlaybackGate';
import type { LandingRig } from './landingPetRig';

const REACTION_NAMES = ['tilt', 'wave', 'hug', 'hop'] as const;
const MOBILE_QUERY = '(max-width: 699px)';
const MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const FRAME_COUNT = 16;
const COLUMNS = 4;
const PLAY_MS = [1250, 1120, 1510, 940] as const;
const LOAD_WINDOW_MS = 2600;
const ASSET_DIR = '/assets/yeongnyangi/original/pet-v2';

type Reaction = { row: number; turn: number };

export function useLandingPetMotion(onReact: (row: number, direct?: boolean) => void, blinkSheet?: string) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef(0);
  const running = useRef(false);
  const queued = useRef<Reaction | null>(null);
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [painted, setPainted] = useState<Reaction | null>(null);
  const [feedback, setFeedback] = useState<Reaction | null>(null);

  const { ref: idleCanvas, canAnimate, isMobile, prefersReducedMotion } = useSpritePlaybackGate<HTMLCanvasElement>({
    rootMargin: '0px',
    mobileQuery: MOBILE_QUERY,
  });
  const [paused, setPaused] = useState(false);
  const [awake, setAwake] = useState(false);
  const portrait = useRef<HTMLImageElement>(null);
  const rig = useRef<LandingRig | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const active = painted !== null && painted === reaction;
  const playing = canAnimate && !paused;
  const still = paused || prefersReducedMotion;

  // Wait for the original responsive portrait. Never download another full-size image for idle motion.
  useEffect(() => {
    const image = portrait.current;
    const surface = idleCanvas.current;
    if (!playing || !image || !surface || !blinkSheet || !MASTER_MOTION_ENABLED ||
        typeof window.requestAnimationFrame !== 'function' || typeof Path2D !== 'function' || !image.decode) return;
    let live = true;
    const eyes = new Image();
    eyes.decoding = 'async';
    eyes.src = blinkSheet;
    void Promise.all([import('./landingPetRig'), image.decode(), eyes.decode()]).then(([module]) => {
      if (!live) return;
      rig.current = module.startLandingPortrait(surface, image, eyes, isMobile);
      setAwake(true);
    }).catch(() => {
      // Keep the static portrait and its established blink patch if a chunk, layer or canvas is unavailable.
    });
    return () => {
      live = false;
      rig.current?.dispose();
      rig.current = null;
      setAwake(false);
      eyes.removeAttribute('src');
    };
  }, [playing, idleCanvas, isMobile, blinkSheet]);

  useEffect(() => {
    const current = rig.current;
    if (!current) return;
    current.pause(active);
  }, [active, awake]);

  useEffect(() => {
    if (!active && feedback) {
      rig.current?.respond(feedback.row === 2 ? 'cheek' : feedback.row === 1 ? 'wink' : 'speak');
    }
  }, [active, feedback]);

  function startDrag(e: PointerEvent<HTMLButtonElement>) {
    if (e.isPrimary && e.button === 0) drag.current = {id: e.pointerId, x: e.clientX, y: e.clientY, moved: false};
  }

  function stroke(e: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.id !== e.pointerId || start.moved || !e.buttons) return;
    const dx = Math.abs(e.clientX - start.x);
    if (dx < 13 || dx < Math.abs(e.clientY - start.y)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (start.x - rect.left) / rect.width, y = (start.y - rect.top) / rect.height;
    start.moved = true;
    rig.current?.respond(x > .74 && y > .4 ? 'tail' : y > .73 ? 'paw' : 'cheek');
  }

  function pet(event: MouseEvent<HTMLButtonElement>) {
    const stroked = drag.current?.moved;
    drag.current = null;
    if (!event.detail || !stroked || !rig.current) react();
  }

  function react(row?: number) {
    const motionAllowed = playing && !document.hidden;
    if (motionAllowed && running.current && queued.current) return;

    const next = { row: row ?? turn.current % REACTION_NAMES.length, turn: turn.current++ };
    setFeedback(next);
    onReact(next.row, row !== undefined);
    if (!motionAllowed) return;
    if (running.current) {
      queued.current = next;
      return;
    }

    running.current = true;
    setReaction(next);
  }

  useEffect(() => {
    const surface = canvas.current;
    if (!reaction || !surface) return;
    if (!playing) {
      running.current = false;
      queued.current = null;
      setReaction(null);
      setPainted(null);
      return;
    }
    const duration = PLAY_MS[reaction.row];
    const context = surface.getContext('2d');
    const reducedMotion = window.matchMedia(MOTION_QUERY);
    const mobile = window.matchMedia(MOBILE_QUERY).matches;
    const cell = mobile ? 576 : 896;
    const image = new Image();
    let live = true;
    let raf = 0;
    let start: number | undefined;
    let lastFrame = -1;

    function finish(dropQueue = false) {
      if (!live) return;
      live = false;
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(raf);
      setPainted(null);
      const next = dropQueue ? null : queued.current;
      queued.current = null;
      running.current = next !== null;
      setReaction(next);
    }

    function stopForPreference() {
      if (document.hidden || reducedMotion.matches) finish(true);
    }

    function paint(frame: number) {
      if (!context || frame === lastFrame) return;
      lastFrame = frame;
      context.clearRect(0, 0, cell, cell);
      context.drawImage(image, (frame % COLUMNS) * cell, Math.floor(frame / COLUMNS) * cell,
        cell, cell, 0, 0, cell, cell);
    }

    function tick(now: number) {
      if (!live) return;
      start ??= now;
      const elapsed = now - start;
      if (elapsed >= duration) {
        finish();
        return;
      }

      const phase = elapsed / duration;
      const eased = duration === PLAY_MS[3] ? phase : phase + .032 * Math.sin(Math.PI * 2 * phase);
      paint(Math.floor(eased * FRAME_COUNT));
      raf = window.requestAnimationFrame(tick);
    }

    const timeout = window.setTimeout(finish, LOAD_WINDOW_MS);
    reducedMotion.addEventListener('change', stopForPreference);
    document.addEventListener('visibilitychange', stopForPreference);

    if (document.hidden || reducedMotion.matches || !context) {
      finish(true);
    } else {
      image.src = `${ASSET_DIR}/${REACTION_NAMES[reaction.row]}-${mobile ? 'mobile' : 'desktop'}.webp`;
      void image.decode().then(() => {
        if (!live) return;
        if (image.naturalWidth !== cell * COLUMNS || image.naturalHeight !== cell * COLUMNS) {
          finish();
          return;
        }

        window.clearTimeout(timeout);
        surface.width = cell;
        surface.height = cell;
        paint(0);
        setPainted(reaction);
        raf = window.requestAnimationFrame(tick);
      }, () => finish());
    }

    return () => {
      live = false;
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(raf);
      reducedMotion.removeEventListener('change', stopForPreference);
      document.removeEventListener('visibilitychange', stopForPreference);
      image.removeAttribute('src');
      surface.width = 1;
      surface.height = 1;
    };
  }, [reaction, playing]);

  return {
    canvas, active, feedback, pet, idleCanvas, portrait, react, startDrag, stroke, still,
    toggle: () => setPaused(value => !value), prefersReducedMotion,
    playingRow: active ? painted.row : undefined,
    awake: playing && awake && !active,
  };
}
