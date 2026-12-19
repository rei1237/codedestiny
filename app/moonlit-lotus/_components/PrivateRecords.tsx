"use client";
import {useCallback, useEffect, useRef, useState} from 'react';
import {Flower2} from 'lucide-react';
import {kstTodayYmd} from '@/app/diary/_lib/kst-date';
import {listRecords, writeRecord, type PrivateRecord} from '../_lib/private-store';
import {filterRecords, recordName, TOPICS, topicOf, WISHES} from '../_lib/wishes';
import WishCard from './WishCard';
import styles from './wishes.module.css';

type Props = {scope:string; onPray?:(row:PrivateRecord)=>void; selectedId?:string};
type Action = 'edit'|'thank'|'delete';

export default function PrivateRecords({scope,onPray,selectedId}:Props) {
  const [rows,setRows] = useState<PrivateRecord[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [day,setDay] = useState('');
  const [topic,setTopic] = useState('');
  const [selected,setSelected] = useState(selectedId ?? '');
  const [busy,setBusy] = useState(false);
  const [action,setAction] = useState<Action | null>(null);
  const [draft,setDraft] = useState('');
  const target = useRef<HTMLButtonElement>(null);
  const refresh = useCallback(async()=>{
    setLoading(true);
    try {
      setRows(await listRecords(scope));
      setAction(null);
      setDraft('');
      setError('');
    } catch {setError('기록을 읽지 못했어요. 다시 불러와 주세요.');}
    finally {setLoading(false);}
  },[scope]);
  useEffect(()=>{void refresh();},[refresh]);
  useEffect(()=>{
    if (!loading) target.current?.scrollIntoView({block:'nearest'});
  },[loading,selected]);

  function begin(next:Action | null,row?:PrivateRecord) {
    setError('');
    setAction(next);
    setDraft((next==='edit' ? row?.text : next==='thank' ? row?.gratitude : '') ?? '');
  }
  async function save(row:PrivateRecord) {
    if (busy || !action || row.scope!==scope) return;
    const text=draft.trim();
    if (action==='edit' && !text && row.kind!=='bow') {
      setError('저장할 글을 적어 주세요.');
      return;
    }
    setBusy(true);
    setError('');
    const changes = action==='delete' ? {deleted:true} :
      action==='thank' ? {fulfilledOn:row.fulfilledOn || kstTodayYmd(),gratitude:text} : {text};
    try {
      const ok = await writeRecord({...row,...changes},row.updatedAt);
      if (!ok) {setError('다른 탭에서 기록이 바뀌었어요. 작성한 글을 복사하고 다시 불러와 주세요.');return;}
      if (action==='delete') setSelected('');
      await refresh();
    } catch {setError('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');}
    finally {setBusy(false);}
  }
  const filtered=filterRecords(rows,day,topic);
  const message=error && <p role="alert">{error} <button disabled={busy} onClick={()=>void refresh()}>기록 다시 불러오기</button></p>;
  return <section className={styles.book}>
    <p className={styles.note}>이 브라우저에만 남는 나의 기록이에요. 다른 기기와 동기화하거나 다른 사람에게 공개하지 않아요.</p>
    <div className={styles.filters}>
      <label>날짜<input type="date" disabled={busy || !!action} value={day} onChange={e=>setDay(e.target.value)}/></label>
      <label>주제<select disabled={busy || !!action} value={topic} onChange={e=>setTopic(e.target.value)}>
        <option value="">모든 기록</option>
        <option value="allPrayers">기도와 소원</option>
        {TOPICS.map(id=><option key={id} value={id}>{WISHES[id].label}</option>)}
      </select></label>
    </div>
    {(day || topic) && <button disabled={busy || !!action} className={styles.link} onClick={()=>{setDay('');setTopic('');}}>필터 지우기</button>}
    {!action && message}
    {loading ? <p role="status">기록을 불러오는 중이에요.</p> :
      !filtered.length ? !error && <p>{rows.length ? '선택한 조건에 맞는 기록이 없어요.' : '아직 기록이 없어요. 소원 연등을 띄우면 여기서 다시 볼 수 있어요.'}</p> :
      <ul className={styles.records}>{filtered.map(row=>{
        const expanded=selected===row.id;
        return <li key={row.id}>
          <button className={styles.summary} aria-expanded={expanded} ref={expanded ? target : null}
            disabled={busy || (!!action && !expanded)}
            onClick={()=>{begin(null);setSelected(expanded ? '' : row.id);}}>
            <span><Flower2 size={18} aria-hidden="true"/>{recordName(row)}</span>
            <time dateTime={row.day}>{row.day}</time>
            {row.fulfilledOn && <strong>이루어졌어요</strong>}
            {!expanded && <span className={styles.excerpt}>{row.text || '조용히 마음을 쉬어간 시간'}</span>}
          </button>
          {expanded && <div className={styles.detail}>
            {action!=='edit' && <p>{row.text || '조용히 마음을 쉬어간 시간'}</p>}
            {row.fulfilledOn && action!=='thank' && <p className={styles.thanks}>{row.fulfilledOn}에 이룬 소원{row.gratitude && '\n'+row.gratitude}</p>}
            {action ? <>
              {action==='delete' ? <p>이 기록을 지울까요? 지운 뒤에는 되돌릴 수 없어요.</p> :
                <label>{action==='thank' ? '감사 한마디 (선택)' : '기록 수정'}
                  <textarea value={draft} maxLength={action==='thank' ? 300 : 2000} rows={4} readOnly={busy}
                    onChange={e=>setDraft(e.target.value)}/>
                </label>}
              {message}
              <div className={styles.actions}>
                <button className={styles.primary} disabled={busy} onClick={()=>void save(row)}>
                  {action==='delete' ? '삭제 확인' : action==='thank' && !row.fulfilledOn ? '이룬 소원으로 저장' : '수정 저장'}
                </button>
                <button disabled={busy} onClick={()=>begin(null)}>취소</button>
              </div>
            </> : <>
              {row.kind==='prayer' && <>
                <div className={styles.actions}>
                  {onPray && <button className={styles.primary} onClick={()=>onPray(row)}>다시 기도하기</button>}
                  <button onClick={()=>begin('thank',row)}>{row.fulfilledOn ? '감사 글 수정' : '이루어졌어요'}</button>
                </div>
                <WishCard topic={topicOf(row)}/>
              </>}
              <div className={styles.actions}>
                <button className={styles.link} onClick={()=>begin('edit',row)}>기록 수정</button>
                <button className={styles.link} onClick={()=>begin('delete')}>기록 삭제</button>
              </div>
            </>}
          </div>}
        </li>;
      })}</ul>}
  </section>;
}
