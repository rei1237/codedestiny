'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useSpritePlaybackGate } from '@/src/hooks/useSpritePlaybackGate';
import type { ConsultationPose } from '../_lib/consultation-motion';
import styles from './consultation-motion.module.css';

declare const __TOSS_BUILD_ID__: string | undefined;
const poseRoot = typeof __TOSS_BUILD_ID__ === 'undefined' ? '/assets/yeongnyangi/consult-motion-v1/' : '';
const roomStyle = {
  '--yn-scene-image': "url('/assets/yeongnyangi/night/consultation-room-mobile.webp')",
} as CSSProperties;
const loadMotion = typeof __TOSS_BUILD_ID__ === 'undefined' ? () => import('../_lib/consultation-motion') : null;
type Props = {
  pose: ConsultationPose;
  line: string;
  children?: ReactNode;
  size?: 'portrait' | 'room' | 'stage' | 'badge' | 'sample';
  className?: string;
};

// The compact offline mini-app keeps its existing illustrations and sprite budget.
export default function ConsultationMotion(props: Props) {
  if (!poseRoot) return <>{props.children}</>;
  return <Portrait key={props.pose} {...props} />;
}

function Portrait({ pose, line, children, size = 'portrait', className = '' }: Props) {
  const gate = useSpritePlaybackGate<HTMLSpanElement>({ rootMargin: '0px' });
  const image = useRef<HTMLImageElement>(null);
  const board = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [missing, setMissing] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    // The server-rendered image can finish loading before hydration binds onLoad.
    const sprite = image.current;
    if (sprite?.complete && sprite.naturalWidth > 0) setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loadMotion || !loaded || !gate.canAnimate || missing) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    loadMotion()
      .then(({ animatePose }) => {
        if (cancelled || !board.current || !image.current) return;
        dispose = animatePose(board.current, image.current, pose, line);
        if (dispose) setRunning(true);
      })
      .catch(() => {
        if (!cancelled) setRunning(false);
      });
    return () => {
      cancelled = true;
      dispose?.();
      setRunning(false);
    };
  }, [loaded, gate.canAnimate, missing, pose, line]);

  if (missing) return <>{children}</>;
  return (
    <span
      className={[styles.motion, styles[size], className].join(' ')}
      style={size === 'room' || size === 'stage' ? roomStyle : undefined}
      data-yn-pose={pose}
      data-playing={running || undefined}
      aria-hidden="true"
      ref={gate.ref}
    >
      <img
        alt=""
        ref={image}
        width="512"
        height="512"
        loading="lazy"
        decoding="async"
        src={poseRoot + pose + '.webp'}
        onLoad={() => setLoaded(true)}
        onError={() => setMissing(true)}
      />
      <canvas ref={board} width={1} height={1} />
    </span>
  );
}
