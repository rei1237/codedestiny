"use client";
import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, BookOpen, BriefcaseBusiness, Coins, Flower2, GraduationCap, Heart, House, Leaf, RotateCcw, Send, Store, Sunrise} from 'lucide-react';
import {kstTodayYmd} from '@/app/diary/_lib/kst-date';
import {writeRecord, type PrivateRecord} from '../_lib/private-store';
import {TOPICS, WISHES, topicOf, type WishTopic} from '../_lib/wishes';
import {PROPS} from '../_ritual/ritual-views';
import WishCard from './WishCard';
import styles from './wishes.module.css';

const MOTIFS = {
  wealth: Coins, love: Heart, reunion: RotateCcw, newYear: Sunrise, job: BriefcaseBusiness,
  business: Store, exam: GraduationCap, health: Leaf, family: House, personal: Flower2,
};
type Props = {
  scope: string;
  initial?: PrivateRecord;
  onRecords: () => void;
  onSaved: (record: PrivateRecord) => void;
};

export default function WishBook({scope,initial,onRecords,onSaved}: Props) {
  const previous = initial?.scope === scope ? initial : undefined;
  const [topic,setTopic] = useState<WishTopic | null>(previous ? topicOf(previous) : null);
  const [text,setText] = useState(previous?.text ?? '');
  const [sent,setSent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const lock = useRef(false);
  const mounted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const swipe = useRef<number | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {mounted.current = false;};
  },[]);
  useEffect(() => {
    heading.current?.focus({preventScroll:true});
    heading.current?.scrollIntoView({block:'nearest'});
  },[topic,sent]);

  function choose(next: WishTopic | null) {
    setError('');
    setTopic(next);
  }
  async function save() {
    if (!topic || sent || lock.current) return;
    if (!text.trim()) {
      setError('연등에 담을 소원을 적어 주세요.');
      editor.current?.focus();
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const now = Date.now();
      const row: PrivateRecord = {
        id: scope+'|prayer|lantern-'+crypto.randomUUID(), scope, kind:'prayer', source:'lantern',
        topic, day:kstTodayYmd(), createdAt:now, updatedAt:now, text:text.trim(),
      };
      const saved = await writeRecord(row);
      if (!saved) throw new Error('wish-not-saved');
      if (mounted.current) {
        setSent(true);
        onSaved(row);
      }
    } catch {
      if (mounted.current) setError('저장하지 못했어요. 글은 그대로 있으니 복사해 두거나 다시 시도해 주세요.');
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  if (!topic) return <section className={styles.book}>
    <h3 tabIndex={-1} ref={heading}>어떤 행운을 빌어 볼까요?</h3>
    <div className={styles.topics}>
      {TOPICS.map(id => {
        const Icon = MOTIFS[id];
        return <button type="button" key={id} onClick={()=>choose(id)}>
          <Icon size={22} strokeWidth={1.7} color={WISHES[id].color} aria-hidden="true"/>{WISHES[id].label}
        </button>;
      })}
    </div>
    <button className={styles.link} onClick={onRecords}><BookOpen size={18} aria-hidden="true"/>지난 기도와 소원 보기</button>
  </section>;

  const wish = WISHES[topic], Icon = MOTIFS[topic];
  return <section className={styles.book} data-writing={!sent}>
    <h3 tabIndex={-1} ref={heading}>{sent ? '소원 연등을 띄웠어요' : wish.label}</h3>
    <div className={styles.scene} data-sent={sent}>
      <div className={styles.lantern} role="img" aria-label={wish.label+' 연등'}
        onPointerDown={event=>{
          if (!sent && !busy) {
            swipe.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }
        }}
        onPointerUp={event=>{
          const from=swipe.current;
          swipe.current=null;
          if (from!==null && from-event.clientY>36) void save();
        }}
        onPointerCancel={()=>{swipe.current=null;}}>
        <img src={PROPS.lanternDim} alt="" draggable={false}/>
        <img src={PROPS.lanternLit} alt="" draggable={false}/>
        <Icon size={20} color={wish.color} strokeWidth={2.2} aria-hidden="true"/>
      </div>
    </div>
    {sent ? <>
      <p className={styles.blessing} role="status">{wish.blessing}<br/>연이가 함께 빌었어요.</p>
      <WishCard topic={topic}/>
      <div className={styles.actions}>
        <button onClick={onRecords}>나의 기록 보기</button>
        <button onClick={()=>{setSent(false);setText('');choose(null);}}>다른 소원 빌기</button>
      </div>
    </> : <>
      <label htmlFor="moonlit-wish">{wish.guide}</label>
      <textarea id="moonlit-wish" ref={editor} rows={3} maxLength={2000} value={text} readOnly={busy}
        placeholder="여기에 소원을 적어 주세요." aria-describedby="wish-private"
        onFocus={e=>e.currentTarget.scrollIntoView({block:'nearest'})}
        onChange={e=>{setText(e.target.value);setError('');}}/>
      <div className={styles.actions}>
        <button className={styles.link} disabled={busy} onClick={()=>choose(null)}><ArrowLeft size={16} aria-hidden="true"/>주제 변경</button>
        <button className={styles.link} disabled={busy || text.length+wish.prayer.length+1>2000 || text.includes(wish.prayer)} onClick={()=>{
          setText(current=>current.trim() ? current+'\n'+wish.prayer : wish.prayer);
          setError('');
          editor.current?.focus();
        }}>추천 기도문 {text.trim() ? '덧붙이기' : '넣기'}</button>
      </div>
      <p className={styles.note} id="wish-private">이 브라우저에만 비공개로 저장돼요. 브라우저 데이터를 지우면 기록도 사라져요.</p>
      {error && <p role="alert">{error}</p>}
      <button className={styles.primary} disabled={busy} onClick={()=>void save()}>
        <Send size={18} aria-hidden="true"/>{busy ? '소원 저장 중' : error && text.trim() ? '다시 띄우기' : '연등 띄우기'}
      </button>
    </>}
  </section>;
}
