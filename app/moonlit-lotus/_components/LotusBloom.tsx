import {useId} from 'react';
import styles from './PrayerBeads.module.css';

// One painted petal per day, opening from the middle out in alternating pairs.
const petals = [[0, 1], [-26, .98], [26, .98], [-51, .94], [51, .94], [-78, .88], [78, .88]] as const;

export default function LotusBloom({lit, painting = false}: {lit: number; painting?: boolean}) {
  const id = useId().replace(/:/g, '');
  const fill = (name: string) => 'url(#' + id + name + ')';
  return <svg viewBox={painting ? '0 0 360 170' : '0 0 200 130'} aria-hidden="true" className={styles.lotus}>
    <defs>
      <linearGradient id={id+'pink'} x2="0" y2="1">
        <stop stopColor="#c14567"/><stop offset=".25" stopColor="#ff9da7"/>
        <stop offset=".68" stopColor="#fff1d6"/><stop offset="1" stopColor="#e38d5e"/>
      </linearGradient>
      <linearGradient id={id+'lake'} x2="0" y2="1">
        <stop stopColor="#4a3b6e"/><stop offset=".47" stopColor="#ee97a1"/>
        <stop offset=".59" stopColor="#ffcf9f"/><stop offset="1" stopColor="#675775"/>
      </linearGradient>
      <radialGradient id={id+'light'}>
        <stop stopColor="#fff3c5"/><stop offset="1" stopColor="#ffd38c" stopOpacity="0"/>
      </radialGradient>
    </defs>
    {painting && <g>
      <rect width="360" height="170" fill={fill('lake')} rx="14"/>
      <circle cx="260" cy="44" r="44" fill={fill('light')}/>
      <circle cx="260" cy="44" r="21" fill="#fff5ce"/>
      <path d="M0 46Q28 34 65 55T159 77Q192 59 232 77T316 60L360 49V94H0Z" fill="#8e6486"/>
      <path d="M0 53Q33 54 70 73T172 89L220 86Q273 84 303 70T360 65V94H0Z" fill="#543f68"/>
      <path d="M0 78Q50 96 180 94T360 76V89Q264 102 180 97T0 88Z" fill="#372d53"/>
      <path d="M232 100h58m-46 5h29m-41 8h69m-58 7h33m-28 9h42m-48 15h23M10 105h76m-43 11h27m-42 26h46m230-13h33"
        stroke="#fff2bf" opacity=".68" strokeLinecap="round"/>
      {[ [33, 26], [76, 56], [129, 19], [189, 35], [316, 23], [274, 132], [80, 108] ].map(([x,y]) =>
        <path key={x} transform={'translate('+x+' '+y+')'} d="M0 -4L1 -1L4 0L1 1L0 4L-1 1L-4 0L-1 -1Z" fill="#ffe3a1"/>)}
    </g>}
    <g transform={painting ? 'translate(80 35)' : undefined}>
      <g fill="none" stroke={painting ? '#ffe3b0' : '#b07859'} opacity=".52">
        <path d="M61 100c-60 7 -24 17 39 17s99 -10 39 -17M47 98c-66 8 -45 25 41 26m46 -1q78 -4 54 -18"/>
        <ellipse cx="100" cy="106" rx="46" ry="6"/>
      </g>
      {petals.map(([angle, scale], i) =>
        <g key={angle} transform={'translate(100 104) rotate('+angle+') scale('+scale+')'}>
          <g className={styles.petal} data-lit={i < lit}>
            <path d="M0 1C-32 -21 -27 -51 -9 -76Q-2 -85 0 -95C6 -79 28 -61 22 -32Q19 -12 0 1Z"
              fill={i < lit ? fill('pink') : '#f7ded8'} stroke={i < lit ? '#af4857' : '#b0807c'} strokeWidth="1.3"/>
            <path d="M0 -5Q-12 -42 0 -88M0 -6Q19 -47 5 -75M-2 -6Q-25 -46 -6 -72" stroke="#fff6d8" strokeWidth="1.5" fill="none" opacity=".75"/>
          </g>
        </g>)}
      <path d="M100 107Q79 103 78 76Q97 80 100 99Q103 80 122 76Q121 103 100 107Z" fill={lit ? '#ffca87' : '#f7ded8'} stroke="#ba7146"/>
      <path d="M100 107Q83 90 100 65Q117 90 100 107Z" fill={lit ? '#fff0bd' : '#fff6ed'} stroke="#ba7146"/>
    </g>
  </svg>;
}
