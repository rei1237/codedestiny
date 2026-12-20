"use client";

import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, BookOpen, ChevronRight, Fish, MessageCircle, Stars, WandSparkles} from 'lucide-react';
import dynamic from 'next/dynamic';
import {RoomSoundControls, useRoomSoundtrack} from './RoomSoundtrack';
import RoomInteractions from './RoomInteractions';
import ServiceNavigation from './ServiceNavigation';
import FreeFortune from '../_components/FreeFortune';
import SortingHat from '../_components/SortingHat';
import DailyTarotCard from '../_components/DailyTarotCard';
import RoomPresence from './RoomPresence';
import './original.css';
import './room.css';
import './room-story.css';
import styles from './room-shelf.module.css';

const StoryPanel = dynamic(() => import('./StoryPanel'), {ssr: false});
const activities = [
  {id: 'daily', label: '오늘의 무료 운세', detail: '출석과 16종 운세', icon: Fish, Panel: FreeFortune},
  {id: 'daily-tarot', label: '오늘·내일 타로', detail: '세 장의 카드 리딩', icon: Stars, Panel: DailyTarotCard},
  {id: 'room-chat', label: '잡담', detail: '영냥이와 말하기', icon: MessageCircle, Panel: RoomInteractions},
  {id: 'sorting-hat', label: '모자 이야기', detail: '내 기숙사 찾기', icon: WandSparkles, Panel: SortingHat},
] as const;

type ActivityId = typeof activities[number]['id'];
type RoomView = ActivityId | 'story' | null;

export default function Room() {
  const [view, setView] = useState<RoomView>(null);
  const [visited, setVisited] = useState<ReadonlySet<ActivityId>>(() => new Set());
  const [storyMood, setStoryMood] = useState<Parameters<typeof useRoomSoundtrack>[0]>('quiet');
  const previousView = useRef<RoomView>(null);
  const panelStart = useRef<HTMLDivElement>(null);
  const sound = useRoomSoundtrack(view === 'story' ? storyMood : 'room', undefined, 'cd:yn:room-sound');
  const activity = activities.find(item => item.id === view);

  useEffect(() => {
    function syncView() {
      const id = location.hash.slice(1);
      const selected = activities.find(item => item.id === id);
      if (selected) {
        // Keep opened readings and chat choices when the visitor returns to the menu.
        setVisited(current => current.has(selected.id) ? current : new Set(current).add(selected.id));
      }
      setView(selected?.id ?? (id === 'story' ? 'story' : null));
    }
    syncView();
    window.addEventListener('hashchange', syncView);
    return () => window.removeEventListener('hashchange', syncView);
  }, []);

  useEffect(() => {
    const previous = previousView.current;
    previousView.current = view;
    if (activity) {
      panelStart.current?.focus({preventScroll: true});
      window.scrollTo(0, 0);
    } else if (!view && previous) {
      document.getElementById(`choose-${previous}`)?.focus();
    }
  }, [view, activity]);

  function closeStory() {
    history.replaceState(history.state, '', location.pathname + location.search);
    setView(null);
  }

  return <div className="ynOriginal">
    <main className={`yeongnyang-room ${styles.room}`}>
      <header className={styles.header}>
        <a className={styles.back} href={activity ? '#room-menu' : '/yeongnyangi/'} aria-label={activity ? '방 둘러보기' : '영냥이 홈으로'}>
          <ArrowLeft size={19} aria-hidden="true"/><span key={activity?'activity':'room'} suppressHydrationWarning data-cd-copy={activity?'yn.room.browse':undefined}>{activity ? '방 둘러보기' : '영냥이 홈'}</span>
        </a>
        <h1 suppressHydrationWarning data-cd-copy="yn.room.title">영냥이의 방</h1>
        <RoomSoundControls sound={sound}/>
      </header>

      <div id="room-menu" className={styles.overview} hidden={Boolean(activity)}>
        <RoomPresence/>
        <div className={styles.directory}>
          <h2 suppressHydrationWarning data-cd-copy="yn.room.browse">방 둘러보기</h2>
          <nav className={styles.shelf} aria-label="영냥이의 방 콘텐츠">
            {activities.map(({id, label, detail, icon: Icon}) =>
              <a key={id} data-cd-card={`yn.room.${id}`} id={`choose-${id}`} href={`#${id}`} className={styles.tile} aria-label={label}>
                <Icon aria-hidden="true"/><span><strong suppressHydrationWarning data-cd-copy={id === "daily" ? undefined : `yn.room.${id}.label`}>{label}</strong><small suppressHydrationWarning data-cd-copy={id === "daily" ? undefined : `yn.room.${id}.detail`}>{detail}</small></span>
                <ChevronRight className={styles.arrow} aria-hidden="true"/>
              </a>
            )}
            <a id="choose-story" className={styles.tile} href="#story" aria-haspopup="dialog">
              <BookOpen aria-hidden="true"/><span><strong suppressHydrationWarning data-cd-copy="yn.room.prologue">프롤로그</strong><small suppressHydrationWarning data-cd-copy="yn.room.opening">내 이름이 네오였던 밤</small></span><ChevronRight className={styles.arrow} aria-hidden="true"/>
            </a>
          </nav>
          <p className={styles.reward}>로그인 후 출석으로 모은 멸치 3마리로 오늘의 운세와 타로를 함께 열어요.</p>
        </div>
      </div>

      <div className={styles.content} hidden={!activity} ref={panelStart} role="region" aria-label={activity?.label} tabIndex={-1}>
        {activities.map(({id, Panel}) => visited.has(id) && <div key={id} hidden={view !== id}><Panel/></div>)}
        <a className={styles.returnLink} href="#room-menu"><ArrowLeft size={17} aria-hidden="true"/><span suppressHydrationWarning data-cd-copy="yn.room.browse">방 둘러보기</span></a>
      </div>
      {view === 'story' && <StoryPanel inRoom onClose={closeStory} onDaily={() => {location.hash = 'daily';}} onMood={setStoryMood} soundControls={<RoomSoundControls sound={sound}/>}/>}
    </main>
    <ServiceNavigation/>
  </div>;
}
