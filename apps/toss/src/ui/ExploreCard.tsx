// 웹 둘러보기와 같은 카드 한 장: 그림 → 질문 → 이름 → 가격(토스 승인 가격, 무료 또는 "가격 확인하기").
import {exploreCard,priceLabel} from '../explore-cards.mjs';
import type {DirectoryItem} from '../home-directory';
import type {SaleProduct} from '../platform';

export default function ExploreCard({item,products=[],onOpen,wide=false}:{item:DirectoryItem;products?:SaleProduct[];onOpen:(item:DirectoryItem)=>void;wide?:boolean}){
 const card=exploreCard(item),price=priceLabel(card.price,{products});
 const large=typeof card.img==='string'&&card.img.endsWith('-320.webp')&&card.web?card.img.replace('-320.webp','-640.webp'):undefined;
 return <button type="button" className={'explore-card'+(wide?' is-wide':'')} onClick={()=>onOpen(item)}>
  <span className="explore-card-art"><img src={card.img} srcSet={large?`${card.img} 320w, ${large} 640w`:undefined} sizes={large?(wide?'(min-width: 560px) 520px, 92vw':'(min-width: 560px) 260px, 46vw'):undefined} alt="" width={320} height={240} loading="lazy" decoding="async" className={card.cutout?'is-cutout':undefined} style={card.focus?{objectPosition:card.focus}:undefined}/></span>
  <span className="explore-card-copy"><strong>{card.q}</strong><small>{card.n}</small><b className={'explore-price is-'+price.kind}>{price.kind==='check'?<>자세히 보기 <span aria-hidden>→</span></>:price.label}</b></span>
 </button>;
}
