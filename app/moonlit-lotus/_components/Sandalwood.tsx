import {useId, type RefObject} from 'react';
import styles from './PrayerBeads.module.css';

// The silk knot anchors the cord while the beads move through it.
export default function Sandalwood({ring}: {ring: RefObject<SVGGElement>}) {
  const id = useId().replace(/:/g, '');
  const fill = (name: string) => 'url(#' + id + name + ')';
  return <svg className={styles.wood} viewBox="0 0 240 268" aria-hidden="true">
    <defs>
      <radialGradient id={id+'wood'} cx=".34" cy=".28" r=".75">
        <stop stopColor="#ffdfad"/><stop offset=".23" stopColor="#ce8648"/>
        <stop offset=".59" stopColor="#9a4e2a"/><stop offset=".87" stopColor="#562416"/>
        <stop offset="1" stopColor="#743620"/>
      </radialGradient>
      <radialGradient id={id+'amber'} cx=".33" cy=".25" r=".8">
        <stop stopColor="#fff8d8"/><stop offset=".24" stopColor="#ffd58e"/>
        <stop offset=".68" stopColor="#d57428"/><stop offset=".88" stopColor="#9d4818"/>
        <stop offset="1" stopColor="#ec9c45"/>
      </radialGradient>
      <linearGradient id={id+'silk'}>
        <stop stopColor="#9e293d"/><stop offset=".25" stopColor="#ed7266"/>
        <stop offset=".68" stopColor="#b82a35"/><stop offset="1" stopColor="#851526"/>
      </linearGradient>
      <g id={id+'grain'} strokeLinecap="round" fill="none">
        <path d="M-14 -4Q-11 -6 -8 -5T2 0Q10 3 14 1M-13 -7Q-10 -11 -3 -7T10 -2M-14 2Q-9 1 -4 5T12 8M-11 8Q-6 8 -3 11T5 13"
          stroke="#491b12" opacity=".39" strokeWidth="1.1"/>
        <path d="M-14 -1Q-8 -2 -2 2T13 5M-12 5Q-6 5 -2 8T8 11M0 -13Q7 -8 11 -9"
          stroke="#ffdfa4" opacity=".5" strokeWidth=".78"/>
      </g>
    </defs>
    <circle cx="120" cy="116" r="96" fill="none" stroke="#953436" strokeWidth="4"/>
    <g ref={ring} className={styles.ring}>
      {Array.from({length: 18}, (_, i) => {
        const angle = i * 20;
        return <g key={i} transform={'rotate('+angle+' 120 116) translate(216 116) rotate('+(-angle)+')'}>
          <circle r="15.55" fill={fill(i % 9 === 0 ? 'amber' : 'wood')} stroke="#703821" strokeWidth=".85"/>
          <use href={'#'+id+'grain'} transform={'rotate('+(i * 37 % 120 - 58)+')'}/>
          <ellipse cx="-6" cy="-8" rx="4.25" ry="2.2" fill="#fff4d2" opacity=".64" transform="rotate(-31 -6 -8)"/>
          <path d="M-10 10Q-6 14 1 14" fill="none" stroke="#f9bc77" opacity=".57"/>
        </g>;
      })}
    </g>
    <g transform="translate(58 190) rotate(25)">
      <path d="M0 -5V12" stroke="#8c3432" strokeWidth="5"/>
      <path d="M-5 31Q-6 49 -14 65Q-3 71 11 68Q5 50 5 31Z" fill={fill('silk')}/>
      <path d="M-4 32Q-6 56 -11 65M-1 32Q-3 58 -6 68M1 32L0 68M4 32Q4 55 8 67" stroke="#ffaf83" strokeWidth="1.1" opacity=".73" fill="none"/>
      <path d="M0 3C-11 9 13 22 14 12S-8 17 0 26C8 17 -15 1 -14 12S11 9 0 3Z" stroke="#912235" strokeWidth="4" fill="none"/>
      <path d="M0 3C-11 9 13 22 14 12S-8 17 0 26C8 17 -15 1 -14 12S11 9 0 3Z" stroke="#ec7467" strokeWidth="1.4" fill="none"/>
      <circle cy="25" r="6.8" fill={fill('amber')} stroke="#94391f"/>
      <rect x="-6" y="30" width="12" height="6" rx="2" fill={fill('silk')}/>
      <path d="M-6 31H6M-6 35H6" stroke="#ffd288" strokeWidth="1.4"/>
    </g>
  </svg>;
}
