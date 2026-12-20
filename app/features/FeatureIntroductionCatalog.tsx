"use client";

import { useMemo, useState } from "react";

type CatalogItem = {
  slug: string;
  title: string;
  href: string;
  description?: string;
  category?: string;
  image?: string;
  cardImage?: string;
  catalogImage?: string;
};

const CATEGORY_ORDER = [
  "사주·심층 상담",
  "관계·궁합",
  "타로·신탁",
  "별자리·동양 점성",
  "오늘·시기",
  "상징·마음",
  "휴식·콘텐츠",
];

export default function FeatureIntroductionCatalog({ items }: { items: CatalogItem[] }) {
  const [category, setCategory] = useState("전체");
  const [query, setQuery] = useState("");
  const categories = CATEGORY_ORDER.filter(value => items.some(item => item.category === value));
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("ko");
    return items.filter(item => {
      const categoryMatches = category === "전체" || item.category === category;
      const textMatches = !needle || `${item.title} ${item.description || ""}`.toLocaleLowerCase("ko").includes(needle);
      return categoryMatches && textMatches;
    });
  }, [category, items, query]);

  return <>
    <div className="featureCatalogTools">
      <label htmlFor="feature-catalog-search" suppressHydrationWarning data-cd-copy="catalog.list.search">기능 이름이나 고민으로 찾기</label>
      <input
        id="feature-catalog-search"
        type="search"
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="예: 재회, 사주, 오늘의 운세"
        autoComplete="off"
      />
      <div className="featureCatalogFilters" role="group" aria-label="기능 분야">
        {["전체", ...categories].map(value => <button
          key={value}
          type="button"
          aria-pressed={category === value}
          onClick={() => setCategory(value)}
        >{value}</button>)}
      </div>
    </div>
    <p className="featureCatalogCount" role="status">{filtered.length}개 서비스</p>
    {filtered.length ? <ul className="featureCatalogList">
      {filtered.map(item => <li key={item.slug} data-cd-card={`catalog.${item.slug}`}>
        <a href={item.href} aria-label={`${item.title} 시작하기`}>
          <div className="featureCatalogCopy">
            <span>{item.category || "기능 소개"}</span>
            <h2 suppressHydrationWarning data-cd-copy={`service.${item.slug}.title`}>{item.title}</h2>
            {item.description ? <p suppressHydrationWarning data-cd-copy={`catalog.${item.slug}.description`}>{item.description}</p> : null}
            <strong suppressHydrationWarning data-cd-copy={`catalog.${item.slug}.start`}>시작하기</strong>
          </div>
          {item.image ? <img data-cd-image={`catalog.${item.slug}.image`} src={item.catalogImage || item.cardImage || item.image} width="320" height="180" alt="" loading="lazy" decoding="async" /> : null}
        </a>
        <a className="featureCatalogDetails" href={`/features/${item.slug}/`} aria-label={`${item.title} 제공 내용과 이용 방법`} suppressHydrationWarning data-cd-copy="catalog.list.details">제공 내용과 이용 방법</a>
      </li>)}
    </ul> : <div className="featureCatalogEmpty">
      <h2 suppressHydrationWarning data-cd-copy="catalog.list.empty">찾는 소개가 없어요.</h2>
      <p suppressHydrationWarning data-cd-copy="catalog.list.retry">검색어를 줄이거나 다른 분야를 선택해 주세요.</p>
      <button type="button" onClick={() => { setQuery(""); setCategory("전체"); }} suppressHydrationWarning data-cd-copy="catalog.list.all">전체 기능 보기</button>
    </div>}
  </>;
}
