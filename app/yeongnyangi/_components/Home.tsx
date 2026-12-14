import type {ReactNode} from 'react';
import FortuneHome from '../_home/FortuneHome';
import ServiceNavigation from '../_home/ServiceNavigation';
import '../_home/original.css';
import {productOffers} from '../_lib/product-offers';
// 꿀단지 이용권 안내는 2026-12-15 D3 A안에서 「상담 크기 고르기」(FishSizeChooser, valueTable) 안으로 들어갔다.
export default function Home({guide,valueTable}:{guide?:ReactNode;valueTable?:ReactNode}){return <div className="ynOriginal"><FortuneHome offers={productOffers} guide={guide} valueTable={valueTable}/><ServiceNavigation/></div>;}
