import {useEffect,useState} from 'react';
import {listRecords} from './private-store';
export function usePondLanterns(scope:string,visible:boolean){
 const [ids,setIds]=useState<string[]>([]);
 useEffect(()=>{
  if(!visible)return;
  let alive=true;
  void listRecords(scope).then(rows=>{if(alive)setIds(rows.filter(row=>row.kind==='prayer').slice(0,3).map(row=>row.id));},()=>{if(alive)setIds([]);});
  return()=>{alive=false;};
 },[visible,scope]);
 return ids;
}
export function gardenMood(date:Date){
 const hour=date.getHours(),month=date.getMonth()+1;
 const time=hour<6||hour>=20?'night':hour<11?'morning':hour<17?'day':'sunset';
 const season=month>=3&&month<=5?'꽃잎이 날리는 봄날':month>=6&&month<=8?'연꽃이 피는 여름':month>=9&&month<=11?'달이 맑은 가을':'포근한 겨울';
 const greeting={morning:'아침 햇살에 어떤 소원을 담을까요?',day:season+', 무엇을 빌어 볼까요?',sunset:'저녁놀에 오늘의 마음을 담아 볼까요?',night:'오늘 밤, 어떤 소원을 빌어 볼까요?'}[time];
 return {time,greeting};
}
