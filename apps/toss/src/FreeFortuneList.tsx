import {useFortunePromoActive} from '../../../app/hooks/useFortunePromo';
import {FREE_PROMO_CATALOG,FREE_PROMO_COPY_KO as copy,FREE_PROMO_GROUPS} from '../../../lib/marketing/free-promo.mjs';
import {freeFortuneHref} from './free-fortune-routes.mjs';
import './free-fortune.css';

// The offline artwork collector already ships /images/free-list/ at its public URL.
const posters=import.meta.glob('../../../public/images/service-introductions/{saju,bias-destiny,animal-destiny,manse,daily-fortune,tarot,ziwei,sukuyo,vedic,astrology,human-design,fortune-prompt-hub}-320.webp',{query:'?url',import:'default',eager:true}) as Record<string,string>;
export default function FreeFortuneList(){
 const promoActive=useFortunePromoActive();
 const groups=FREE_PROMO_GROUPS.map(group=>({...group,items:group.items.flatMap(item=>{
   const href=freeFortuneHref(item);
   return href?[{item,href}]:[];
 })})).filter(group=>group.items.length);
 return <section className="free-fortune"><h1>무료 운세 전체 목록</h1><p>궁금한 주제를 골라 풀이를 시작하세요.</p>
 {groups.map(group=><details className="world-disclosure" key={group.id}><summary>{copy[group.labelKey as keyof typeof copy]}</summary>
 <ul>{group.items.map(({item,href})=>{
   const meta=FREE_PROMO_CATALOG[item.id];
   const image=String(meta.image);
   return <li key={item.id}><a data-free-item={item.id} href={href}>
     <img src={image.startsWith('/images/free-list/')?image:posters['../../../public'+image]} alt="" width={80} height={54}/>
     <span><strong>{item.ko}</strong><small>{meta.description}</small></span>
   </a></li>;
 })}</ul></details>)}
 <p>{promoActive?copy.note:'지금 무료로 시작할 수 있는 운세예요.'}</p><a href="/?world=ggulggul">꿀꿀운세로 돌아가기</a></section>;
}
