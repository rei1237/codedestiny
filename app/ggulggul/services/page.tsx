import type {Metadata} from 'next';
import {pageOpenGraph} from '@/lib/seo/page-open-graph';
import {FLOW_V2} from '@/lib/flow-v2/flags.mjs';
import {SERVICES_DIRECTORY} from '@/lib/catalog/services-directory.mjs';
import ExplorePage from '@/app/components/explore/ExplorePage';
import ko from '@/public/i18n/ko/explore.json';
import concept from '@/public/i18n/ko/concept.json';

// 둘러보기: 운세를 모아 보는 화면은 여기 하나다(2026-12-28 통합 개편). 카드 목록의 정본은 lib/marketing/explore-cards.mjs.
// 조건(?topic= ?worry= ?q= …)이 붙은 주소의 canonical 도 이 주소 하나다.
const url='https://code-destiny.com/ggulggul/services/';
const {title,description}=ko.explore.meta;
export const metadata:Metadata={
 title,
 description,
 alternates:{canonical:url},
 robots:FLOW_V2?undefined:{index:false,follow:true},
 openGraph:{...pageOpenGraph(url),title,description},
};
export default function ServicesPage(){return <ExplorePage copy={ko.explore} conceptCopy={concept} directory={SERVICES_DIRECTORY}/>;}
