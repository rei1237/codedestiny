import type {Metadata} from 'next';
import {yeongnyangiShareMetadata} from '../_lib/share-image';
import LibraryRedirect from './LibraryRedirect';
const TITLE='영냥이 나의 상담 | 꿀꿀 운세';
const DESCRIPTION='내 CODE DESTINY 계정에 저장된 영냥이 상담과 생성 상태를 확인하고 이전 결과를 다시 펼쳐보세요.';
export const metadata:Metadata={title:TITLE,description:DESCRIPTION,robots:{index:false,follow:false},...yeongnyangiShareMetadata(TITLE,DESCRIPTION)};
// 옛 영냥이 보관함 주소. 화면은 꿀꿀운세 보관함(영냥이만 보기)으로 옮기고, 색인 제외(noindex)는 그대로 둔다.
export default function Page(){return <LibraryRedirect/>;}
