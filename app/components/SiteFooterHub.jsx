import BrandFriends from "./BrandFriends";
import HelpDesk from "./HelpDesk";
import styles from "./SiteFooterHub.module.css";
import { BUSINESS_IDENTITY } from "../../lib/site-policy-config";
import { IS_APP_BUILD } from "../../lib/app-build-target";
import { FOOTER_BYLINE, FOOTER_LINKS, FOOTER_NOTICE, FOOTER_TRUST_LINKS } from "../../lib/brand/site-footer";

// 2026-10-16 "직관성": 모든 푸터가 같은 최소 규격이다(lib/brand/site-footer.ts) —
// 전문성 한 줄 → 정책 링크 → 안내 한 줄 → 사업자 정보. 환불·면책 요약 문단, SNS, 펼쳐 둔 길잡이 카드는 걷어냈다.
// 환불·면책 전문은 /refund-policy/·/disclaimer/ 에 있다.
// 🔴 전문을 푸터에 다시 싣지 않는다 — 푸터는 모든 페이지에 붙으므로 전문을 담으면 색인 페이지가 같은 본문을
// 공유한다(2026-08-24 out/ 실측: 사이트맵 371개 중 279개가 같은 1,013자를 본문으로 가졌다).
// 2026-12-28: 접어 두던 서비스 링크 70개는 "전체 서비스 보기" 링크 하나로 줄였다. 도착지 /ggulggul/services/ 가 서비스
// 카드와 디렉터리(lib/catalog/services-directory.mjs)로 같은 주소를 잇는다. 새 색인 페이지는 거기에 넣는다.
const SITE_FOOTER_HUB_TEXT_TRANSLATIONS = {
  ko: {
    "siteFooter.005": "상호명",
    "siteFooter.006": "대표자",
    "siteFooter.007": "사업자등록번호",
    "siteFooter.008": "통신판매업 신고번호",
    "siteFooter.009": "연락처",
    "siteFooter.010": "이메일",
    "siteFooter.011": "사업장 주소",
  },
};

function siteFooterHubText(key) {
  return SITE_FOOTER_HUB_TEXT_TRANSLATIONS.ko[key] || "Translation pending";
}

// 값은 lib/site-policy-config.js 의 BUSINESS_IDENTITY 가 정본이다 — /contact 본문이 같은
// 값을 쓰므로 여기 다시 적으면 두 화면이 갈린다. 라벨(key)만 이 파일이 정한다.
const BUSINESS_INFO_ROWS = [
  { key: "siteFooter.005", value: BUSINESS_IDENTITY.companyName },
  { key: "siteFooter.006", value: BUSINESS_IDENTITY.representative },
  { key: "siteFooter.007", value: BUSINESS_IDENTITY.registrationNumber },
  { key: "siteFooter.008", value: BUSINESS_IDENTITY.mailOrderNumber },
  { key: "siteFooter.009", value: BUSINESS_IDENTITY.phone },
  { key: "siteFooter.010", value: BUSINESS_IDENTITY.email },
  { key: "siteFooter.011", value: BUSINESS_IDENTITY.address },
];

export default function SiteFooterHub() {
  return (
    <footer className={styles.sfhRoot} aria-label="사이트 정보">
      <HelpDesk />
      <div className={styles.sfhShell}>
        <p className={styles.sfhByline}>
          <a href="/about/#author">
            <BrandFriends yeoni="/icons/moonlight-garden-v1-512.webp" />
            <span><strong>꿀꿀 운세</strong> — <span data-cd-trans="footer.byline">{FOOTER_BYLINE}</span></span>
          </a>
        </p>

        {/* 🔴 정책 링크·안내·사업자 정보는 **앱에서도 남긴다** — Play 정책과 전자상거래법상 앱 안에 접근 경로가 있어야 한다. */}
        <nav aria-label="회사 및 정책 링크" className={styles.sfhPolicyNav}>
          {FOOTER_LINKS.map((link) => (
            <a key={link.href} href={link.href} data-cd-trans={link.trans} className={link.strong ? `${styles.sfhPolicyLink} ${styles.sfhPolicyLinkStrong}` : styles.sfhPolicyLink}>
              {link.text}
            </a>
          ))}
          <span className={styles.sfhBreak} aria-hidden="true" />
          {FOOTER_TRUST_LINKS.map((link) => (
            <a key={link.href} href={link.href} data-cd-trans={link.trans} className={`${styles.sfhPolicyLink} ${styles.sfhPolicyLinkQuiet}`}>
              {link.text}
            </a>
          ))}
          {/* 동의 배너를 다시 연다(AnalyticsConsent 가 data-cd-cookie-settings 클릭을 받는다). 앱은 웹 배너를 쓰지 않는다. */}
          {!IS_APP_BUILD && (
            <button type="button" data-cd-cookie-settings className={`${styles.sfhPolicyLink} ${styles.sfhPolicyLinkQuiet} ${styles.sfhCookieButton}`}>
              쿠키 설정
            </button>
          )}
        </nav>

        <p className={styles.sfhNotice} data-cd-trans="footer.disclaimerNote">{FOOTER_NOTICE}</p>

        <section aria-label="사업자 정보" className={styles.sfhBusiness}>
          {BUSINESS_INFO_ROWS.map((row) => (
            <span key={row.key}>
              {siteFooterHubText(row.key)}{" "}
              {/* 법인 상호·대표자명·신고번호·사업장 주소는 **등록된 그대로가 법적 형식**이라
                  번역하지 않는다. data-cd-no-trans 로 런타임 번역 대상에서 명시적으로 제외한다. */}
              <span data-cd-no-trans>{row.value}</span>
            </span>
          ))}
        </section>

        <nav aria-labelledby="site-footer-business-audience">
          <strong id="site-footer-business-audience" data-cd-trans="footer.businessAudience">기업·개발자</strong>{" "}
          <a className={styles.sfhPolicyLink} href="/business/api/" data-cd-trans="footer.businessApiLink">운세 API · 요금 및 연동</a>
        </nav>

        {/* 전체 서비스 링크는 웹 전용이다(2026-09-03 사용자 결정 — 앱에는 하단 탭바와 홈 IA 가 있다). */}
        {!IS_APP_BUILD && (
          <a className={styles.sfhPolicyLink} href="/ggulggul/services/" data-cd-trans="footer.allServices">전체 서비스 보기</a>
        )}

        <p className={styles.sfhCopyright}>© 2026 꿀꿀 운세 · CODE DESTINY</p>
      </div>
    </footer>
  );
}
