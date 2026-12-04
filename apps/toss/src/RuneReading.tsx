import StonehengeRune from '../../../StonehengeRune';
import {shareService} from './platform';
import {useFreeFortuneFeature} from '../../../app/hooks/useFortunePromo';

export default function RuneReading(){
  const available=useFreeFortuneFeature('stonehenge-runes-triad');
  return <>
    {!available&&<p role="status">룬 상담의 무료 이용 기간이 끝났어요. 현재 토스에서는 새 리딩을 시작할 수 없어요.</p>}
    <StonehengeRune priceLabel={()=>'신규 이용 종료'} onHome={()=>location.assign('/?world=ggulggul')} onShare={shareService} shareLabel="토스에서 공유하기"/>
  </>;
}
