import {useFortunePromoActive} from '../../../app/hooks/useFortunePromo';
import {FREE_PROMO_CATALOG,FREE_PROMO_COPY_KO as copy,FREE_PROMO_GROUPS} from '../../../lib/marketing/free-promo.mjs';
import {freeFortuneHref} from './free-fortune-routes.mjs';

// Plain public paths: the bundle collector ships every /images/ URL the code names.
const groups=FREE_PROMO_GROUPS.map(group=>({...group,items:group.items.flatMap(item=>{
  const href=freeFortuneHref(item);
  return href?[{item,href}]:[];
})})).filter(group=>group.items.length);

// Same card as the explore grid: picture, the reading's name, a short line, then "무료". Nothing is folded away.
export function FreeReadingCards({headingLevel=2}:{headingLevel?:2|3}){
 const promoActive=useFortunePromoActive();
 const Heading=headingLevel===2?'h2':'h3';
 return <>{groups.map(group=><section className="free-fortune-group" key={group.id} aria-labelledby={'free-group-'+group.id}><Heading id={'free-group-'+group.id}>{copy[group.labelKey as keyof typeof copy]}</Heading>
 <div className="explore-card-grid">{group.items.map(({item,href})=>{
   const meta=FREE_PROMO_CATALOG[item.id];
   const image=String(meta.image);
   return <a key={item.id} className="explore-card" data-free-item={item.id} href={href}>
     <span className="explore-card-art"><img src={image} alt="" width={320} height={240} loading="lazy" decoding="async"/></span>
     <span className="explore-card-copy"><strong>{meta.description}</strong><small>{item.ko}</small>{promoActive&&<b className="explore-price is-free">무료</b>}</span>
   </a>;
 })}</div></section>)}</>;
}

export default function FreeFortuneList(){
 const promoActive=useFortunePromoActive();
 return <section className="free-fortune"><h1>무료 운세 전체 목록</h1><p>궁금한 주제를 골라 풀이를 시작하세요.</p>
 <FreeReadingCards/>
 <p>{promoActive?copy.note:'지금 무료로 시작할 수 있는 운세예요.'}</p><a href="/?world=ggulggul">꿀꿀운세로 돌아가기</a></section>;
}
