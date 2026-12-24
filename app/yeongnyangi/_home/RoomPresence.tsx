'use client';
import {useState} from 'react';
import {ChevronRight, Moon} from 'lucide-react';
import {PUBLIC_RECORD_PATH} from '@/lib/seo/public-record-copy.mjs';
import NightBloomMotion from '../_components/NightBloomMotion';
import {RoomPetMascot as PetMascot} from '../_components/PetMascot';
import {useImageAlt} from '@/lib/i18n/useImageAlt';

const asset=(name:string)=>`/assets/yeongnyangi/original/${name}.webp`;
const petLines=[
 ['뭘 그렇게 봐.','…모자 비뚤어졌어?'],
 ['손 흔든 거 아니야.','…아무튼, 반가워.'],
 ['고등어? 잠깐 줘 봐.','냄새만 맡는다니까.'],
 ['봤어?','아니, 바닥이 나를 밀었어.'],
];
export default function RoomPresence({atlasSize=1024}:{atlasSize?:number}){
 const imgAlt=useImageAlt();
 const [reaction,setReaction]=useState<number|null>(null);
 const speech=reaction===null?['대통령의 운명을 읽던 눈으로,','이번엔 네 운명을 본다.']:petLines[reaction]??petLines[0];
 return <section className="room-presence" aria-label="달빛 아래 영냥이의 점술방">
    <img className="room-scenery" src={asset('room-1440')} srcSet={`${asset('room-780')} 780w, ${asset('room-1440')} 1440w`} sizes="(min-width: 900px) 58vw, 100vw" width={1440} height={810} alt="" fetchPriority="high"/>
    <span className="room-garden" aria-hidden="true"><span className="room-garden-lotus" data-yn-bloom="lotus"/></span>
    <NightBloomMotion className="room-bloom-motion"/>
    <div className="room-welcome"><Moon size={14}/>잠깐, 여기서 쉬어가.</div>
    <div className="room-cat-speech" aria-live="polite" aria-atomic="true">{speech[0]}<br/>{speech[1]}</div>
    <PetMascot atlasSize={atlasSize} className="room-resident" alt={imgAlt('yeongnyangiOnCushion','방석 위에서 이야기를 기다리는 영냥이')} onReact={setReaction}/>
    <p className="room-presence-caption">
      <a href={PUBLIC_RECORD_PATH}>
        <span>2024년 5월, 윤석열 대통령의 탄핵 가능성을 짚다<strong>당시 풀이와 2025년 파면 결정 비교하기</strong></span>
        <ChevronRight size={15} aria-hidden="true"/>
      </a>
    </p>
   </section>;
}
