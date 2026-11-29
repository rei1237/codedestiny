'use client';

import { useEffect, useRef, useState } from 'react';

const REACTION_NAMES = ['tilt', 'wave', 'hug', 'hop'] as const;
const MOBILE_QUERY = '(max-width: 699px)';
const MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const FRAME_COUNT = 16;
const COLUMNS = 4;
const PLAY_MS = 900;
const LOAD_WINDOW_MS = 2600;
const ASSET_DIR = '/assets/yeongnyangi/original/pet-v2';

type Reaction = { row: number; turn: number };

export function useLandingPetMotion(onReact: (row: number) => void) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef(0);
  const running = useRef(false);
  const queued = useRef<Reaction | null>(null);
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [painted, setPainted] = useState<Reaction | null>(null);
  const [feedback, setFeedback] = useState<Reaction | null>(null);

  function pet() {
    const motionAllowed = !window.matchMedia(MOTION_QUERY).matches && !document.hidden;
    if (motionAllowed && running.current && queued.current) return;

    const next = { row: turn.current % REACTION_NAMES.length, turn: turn.current++ };
    setFeedback(next);
    onReact(next.row);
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
      if (elapsed >= PLAY_MS) {
        finish();
        return;
      }

      paint(Math.floor(elapsed * FRAME_COUNT / PLAY_MS));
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
  }, [reaction]);

  return { canvas, active: painted !== null && painted === reaction, feedback, pet };
}
