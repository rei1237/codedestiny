"use client";
import {useContext, useEffect, useRef, useState} from 'react';
import {Download, Link2, Share2} from 'lucide-react';
import {SpacePlatformContext} from '../_lib/space-platform';
import {CARD_GREETING, WISH_LINK, WISHES, type WishTopic} from '../_lib/wishes';
import {PROPS} from '../_ritual/ritual-views';
import styles from './wishes.module.css';

const filename = 'moonlit-lotus.png';

// Only catalogue data and public illustrations enter the drawing.
async function drawCard(canvas: HTMLCanvasElement, topic: WishTopic) {
  const ctx=canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-unavailable');
  const wish=WISHES[topic];
  const [art,lotus]=await Promise.all(['/assets/moonlit-lotus/entry-v2/yeoni-768.webp',PROPS.lanternLit].map(async src=>{
    const image=new Image();
    image.src=src;
    await image.decode();
    return image;
  }));
  const font='CodeDestinyHan, "Apple SD Gothic Neo", "Malgun Gothic", serif';
  await document.fonts?.load('64px '+font,wish.blessing).catch(()=>{});
  ctx.fillStyle='#fff6e7';
  ctx.fillRect(0,0,1080,1440);
  ctx.drawImage(art,0,0,1080,720);
  ctx.strokeStyle='#d8ac6b';
  ctx.lineWidth=3;
  ctx.strokeRect(30,30,1020,1380);
  ctx.drawImage(lotus,452,625,176,176);
  ctx.textAlign='center';
  ctx.fillStyle=wish.color;
  ctx.font='bold 45px '+font;
  ctx.fillText(wish.label,540,855);
  ctx.font='64px '+font;
  ctx.fillStyle='#4b243d';
  wish.blessing.split('\n').forEach((line,i)=>ctx.fillText(line,540,989+i*94,942));
  ctx.font='42px '+font;
  ctx.fillText(CARD_GREETING,540,1214,940);
  ctx.fillStyle=wish.color;
  ctx.font='38px '+font;
  ctx.fillText('꿀꿀운세 · 달빛 연화당',540,1342);
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) : reject(new Error('png-failed')),'image/png'));
}

export default function WishCard({topic}:{topic:WishTopic}) {
  const platform=useContext(SpacePlatformContext);
  const canvas=useRef<HTMLCanvasElement>(null);
  const [open,setOpen]=useState(false);
  const [png,setPng]=useState<Blob | null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [manual,setManual]=useState(false);
  const [failure,setFailure]=useState(false);
  useEffect(()=>{
    const preview=canvas.current;
    if (!open || !preview) return;
    let live=true;
    drawCard(preview,topic).then(blob=>{if (live) setPng(blob);},()=>{if (live) setFailure(true);});
    return ()=>{live=false;};
  },[open,topic]);
  useEffect(()=>{
    if (png) canvas.current?.scrollIntoView({block:'nearest'});
  },[png]);

  async function send(share:boolean) {
    if (!png || busy) return;
    setBusy(true);
    setMessage('');
    try {
      if (share) {
        const files=[new File([png],filename,{type:'image/png'})];
        if (!navigator.share || !navigator.canShare?.({files})) {
          setMessage('이 기기에서는 사진 공유를 지원하지 않아요. PNG를 저장한 뒤 함께 나눠 주세요.');
          return;
        }
        await navigator.share({files});
        setMessage('기기의 공유 메뉴에 카드를 전달했어요.');
      } else {
        if (platform) await platform.savePhoto(png,filename);
        else {
          const link=document.createElement('a');
          link.href=URL.createObjectURL(png);
          link.download=filename;
          link.click();
          setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        }
        setMessage('PNG 저장을 요청했어요. 저장한 파일을 확인해 주세요.');
      }
    } catch(error) {
      setMessage(error instanceof Error && error.name==='AbortError' ? '공유를 취소했어요.' :
        share ? '공유하지 못했어요. PNG 저장을 이용해 주세요.' : '저장하지 못했어요. 기기 권한을 확인해 주세요.');
    } finally {setBusy(false);}
  }

  async function copyLink() {
    try {await navigator.clipboard.writeText(WISH_LINK);setMessage('연화당 입구 링크를 복사했어요.');}
    catch {setManual(true);setMessage('아래 주소를 눌러 직접 복사해 주세요.');}
  }
  const wish=WISHES[topic];
  return <div className={styles.card}>
    <button type="button" aria-expanded={open} disabled={busy} onClick={()=>{
      setPng(null);setMessage('');setManual(false);setFailure(false);setOpen(!open);
    }}><Share2 size={18} aria-hidden="true"/>{open ? '기원 카드 접기' : '기원 카드 미리보기'}</button>
    {open && <>
      <p className={styles.note}>카드에는 주제와 덕담만 담겨요. 소원 원문과 계정 정보는 들어가지 않아요.</p>
      <canvas ref={canvas} width={1080} height={1440} hidden={!png} role="img"
        aria-label={[wish.label,wish.blessing,CARD_GREETING].join(' ')}/>
      {!png && <p role="status">{failure ? '그림을 불러오지 못했어요. 카드를 접었다가 다시 열어 주세요.' : '기원 카드를 그리는 중이에요.'}</p>}
      <div className={styles.actions}>
        <button className={styles.primary} disabled={!png || busy} onClick={()=>void send(true)}><Share2 size={18} aria-hidden="true"/>카드 공유</button>
        <button disabled={!png || busy} onClick={()=>void send(false)}><Download size={18} aria-hidden="true"/>PNG 저장</button>
      </div>
      <button className={styles.link} onClick={()=>void copyLink()}><Link2 size={18} aria-hidden="true"/>연화당 링크 복사</button>
      {message && <p role="status">{message}</p>}
      {manual && <input readOnly value={WISH_LINK} aria-label="연화당 링크" onFocus={e=>e.currentTarget.select()}/>}
    </>}
  </div>;
}
