/**
 * 이용약관 정본
 * — 이 파일이 약관 본문의 유일한 원본이다.
 *   독립 페이지(/terms, /terms-of-service)와 회원가입 동의 화면(app/signup/SignupClient.tsx)이
 *   모두 이 컴포넌트를 렌더하므로, 동의한 문서와 공개된 문서가 항상 일치한다.
 * — 12조는 과거 분기됐던 두 판(공개판/가입동의판)의 합집합이다. 어느 쪽에만 있던 조항도
 *   버리지 않았다: 공급시기·중복결제(구 가입동의판) + 7일 청약철회·표시광고 상이·환급기한·로그보관(구 공개판).
 * — TERMS_SECTIONS는 목차(policy-doc__toc)와 본문이 공유한다. 여기만 고치면 둘 다 따라온다.
 */
import { OPERATOR_NAME, SUPPORT_EMAIL } from "../../lib/site-policy-config";
import Link from "next/link";
import { NEO_EDUCATION_POLICY } from "../../lib/neo-education/policy.mjs";

export const TERMS_EFFECTIVE_DATE = "2026-11-05";

export const TERMS_SECTIONS = [
  {
    id: "purpose",
    heading: "1. 약관의 목적 / Purpose",
    body: (
      <p>
        본 약관은 Code Destiny가 제공하는 온라인 서비스의 이용 조건과 절차, 당사자 간 권리·의무 및 책임사항을 규정합니다. These terms govern access to and use of Code Destiny services, including rights, obligations, and liabilities.
      </p>
    ),
  },
  {
    id: "scope",
    heading: "2. 적용 대상 및 동의 / Scope and Acceptance",
    body: (
      <p>
        이용자가 서비스에 접속하거나 이용을 계속하는 경우 본 약관 및 관련 정책(개인정보처리방침 포함)에 동의한 것으로 봅니다. By accessing or using the service, you agree to these Terms and related policies.
      </p>
    ),
  },
  {
    id: "service",
    heading: "3. 서비스 내용 / Service Description",
    body: (
      <>
        <p>
          Code Destiny는 사주/타로/운세 기반의 해석 콘텐츠를 제공하며, 서비스 품질 향상을 위해 기능이 추가/변경/중단될 수 있습니다. We may update features, modify content, or suspend parts of the service without prior notice when reasonably required.
        </p>
        <p>
          서비스 주소: https://code-destiny.com
          <br />
          운영자: {OPERATOR_NAME}
        </p>
      </>
    ),
  },
  {
    id: "cookies-and-ads",
    heading: "4. 쿠키 및 제3자 광고 / Cookies and Third-Party Ads",
    body: (
      <p>
        서비스는 기능 제공, 이용 통계, 광고 제공을 위해 쿠키 및 유사 기술을 사용할 수 있습니다. Google AdSense를 포함한 제3자 광고 네트워크는 사용자 관심사 기반 광고를 위해 쿠키를 사용할 수 있으며, 이용자는 브라우저 설정 또는 Google 광고 설정에서 이를 관리할 수 있습니다.
      </p>
    ),
  },
  {
    id: "eligibility",
    heading: "5. 이용자 자격 및 책임 / Eligibility and User Responsibility",
    body: (
      <p>
        대한민국 관련 법령에 따라 만 14세 미만은 회원가입 및 본 서비스를 이용할 수 없으며, 이용자는 정확한 정보 입력 및 계정/기기 보안 관리 책임을 부담합니다. 법령 위반, 권리 침해, 자동화된 비정상 접근, 서비스 방해 행위를 해서는 안 됩니다. Users under 14 years of age are not permitted to register or use the service.
      </p>
    ),
  },
  {
    id: "prohibited",
    heading: "6. 금지행위 / Prohibited Conduct",
    body: (
      <p>
        (1) 서비스 역설계, 크롤링, 무단 자동화 접근 (2) 악성코드 유포 및 보안 취약점 악용 (3) 타인의 개인정보 무단 수집/도용 (4) 불법 콘텐츠 게시 (5) 운영을 방해하는 일체의 행위는 금지됩니다. 기업 API 구매 계정에는 기업 API 이용 특약(v1)이 적용됩니다. 구매한 상품의 이용 기간과 문서에 표시된 호출 한도 안에서 서버 키로 공식 API를 호출하고 사업자 소유 앱·웹사이트에 응답을 표시할 수 있습니다. 키를 제3자에게 공유할 수 없습니다. We may block or suspend access for violations.
      </p>
    ),
  },
  {
    id: "fair-use",
    heading: "7. 공정이용 및 비정상 이용 제한 / Fair Use and Restriction of Abnormal Use",
    body: (
      <>
        <p>
          이용자는 유효한 이용권을 보유하는 동안 아래에서 정하는 비정상 이용에 해당하지 않는 한 추가 요금 없이 <strong>라이트 운세를 횟수 제한 없이</strong> 이용할 수 있고, 그 밖의 유료 기능은 <strong>해당 등급의 적용 가격 범위(1회 정상 판매가 기준) 이하의 기능</strong>을 <strong>등급별 상담 한도 이내에서</strong> 이용할 수 있습니다(이하 &quot;정액 이용&quot;). 라이트 운세는 이용권 안내 화면에 목록으로 표시된 운세 상품을 말하며 대표 상담은 포함되지 않습니다. 라이트 운세는 별도 이용 기간 없이 이용권을 보유하는 동안 이용할 수 있습니다. 등급별 판매가(작은 꿀단지 14,900원 · 중간 꿀단지 34,900원 · 큰 꿀단지 64,900원 · 패밀리 꿀단지 154,000원), 적용 가격 범위(작은 꿀단지 5,000원 · 중간 꿀단지 10,000원 · 큰 꿀단지 30,000원 이하, 패밀리 꿀단지는 금액 상한 없음)와 상담 한도(작은 꿀단지 20,000원 · 중간 꿀단지 60,000원 · 큰 꿀단지 120,000원 · 패밀리 꿀단지 350,000원)는 결제 화면에 표시됩니다. 상담 한도에서 차감되는 금액은 <strong>해당 서비스의 정상 판매가</strong>이며, 할인·프로모션가가 적용된 경우에도 정상 판매가를 기준으로 합니다. 상담 한도를 모두 사용해도 이용권은 유지되며, 라이트 운세를 계속 이용할 수 있고 그 밖의 유료 기능은 단건 결제, 월정석 또는 이용권 재구매로 이용할 수 있습니다. 이미 구매한 이용권의 결제 금액과 상담 한도는 바뀌지 않으며, 라이트 운세 혜택은 유효한 모든 이용권에 적용됩니다. Pass holders may use Light Readings without a usage-count limit and, for other paid features, those whose standard list price is at or below their tier&apos;s coverage band (Small Honey Jar KRW 5,000 · Medium Honey Jar KRW 10,000 · Large Honey Jar KRW 30,000; the Family Honey Jar has no per-item cap) without additional charge, subject to each tier&apos;s consultation allowance (Small Honey Jar KRW 20,000 · Medium Honey Jar KRW 60,000 · Large Honey Jar KRW 120,000 · Family Honey Jar KRW 350,000), shown on the payment screen. Light Readings are the products listed on the pass information screen, have no separate time limit, and do not include signature consultations. The amount deducted from the allowance is the standard list price, even where a discounted or promotional price applies. When the allowance is fully used the pass stays active: Light Readings remain available, and other paid features are available via single payment, Moonstones, or buying a new pass. The amount paid and the allowance of a pass already purchased do not change, and the Light Reading benefit applies to every valid pass.
        </p>
        <p>
          <strong>패밀리 꿀단지 이용권은 1회 정상 판매가에 상한이 없어</strong>, 전문가 상담과 같은 고가 상품도 구매 당시 고지된 상담 한도 안에서 이용할 수 있습니다. 그 외 등급은 정상 판매가가 해당 등급의 적용 가격 범위를 넘는 상품을 단건 결제 또는 월정석으로 이용합니다. <strong>라이트 운세가 아닌 기능의 이용 가능 여부는 적용 가격 범위와 상담 한도로 판정하며, 이용 횟수를 세는 별도의 포함 횟수 제도는 두지 않습니다.</strong> 남은 상담 한도는 결제 화면에서 확인할 수 있습니다. 남은 상담 한도가 5,000원 미만이면 소진된 것으로 보아 이용권을 새로 구매할 수 있으며, 이때 새 상담 한도로 다시 시작하고 남은 금액은 새 이용권으로 넘어가지 않습니다. <strong>상담 한도는 이 조에서 정하는 &quot;비정상 이용&quot;과 무관한 상품 구성이며, 모두 사용한 사실만으로는 어떠한 제재도 이루어지지 않습니다.</strong> The Family Honey Jar pass has no per-item price cap, so high-priced products such as expert consultations are included within the allowance disclosed at purchase. For other tiers, products priced above the tier&apos;s coverage band are purchased via single payment or Moonstones. There is no separate included-use count: features other than Light Readings are decided by the coverage band and the allowance. The remaining amount is shown on the payment screen. When less than KRW 5,000 remains, the allowance counts as used up and you may buy a new pass, which starts with a new allowance; the remainder does not carry over. This allowance is a product term, not a sanction, and exhausting it never blocks access.
        </p>
        <p>
          라이트 운세의 횟수 제한 없는 이용은 이용자 본인의 정상적인 이용을 전제로 합니다. <strong>스크립트·봇 등을 이용한 대량 요청과 같은 비정상적인 자동화 이용</strong>은 제6조와 이 조의 절차에 따라 제한될 수 있습니다. Unlimited Light Readings assume ordinary personal use; abnormal automated use, such as bulk requests through scripts or bots, may be restricted under Section 6 and the procedure in this section.
        </p>
        <p>
          이용권은 <strong>계약자 1인이 사용하는 것을 전제로 제공되며, 제3자에게 양도·대여하거나 계정을 공유할 수 없습니다.</strong> 이는 정액 이용의 전제 조건이며, 이를 위반한 이용은 아래 비정상 이용 판단에서 함께 고려됩니다. A pass is provided for use by the contracting individual only and may not be transferred, lent, or shared.
        </p>
        <p>
          회사는 서비스 안정성과 자동화 남용 방지를 위해 <strong>모든 이용자에게 동일하게 적용되는 상시 기술 조치</strong>를 운영합니다. 여기에는 단위 시간당 요청 수 제한, 동일 요청의 중복 실행 방지, 생성 작업의 동시 실행 제한이 포함됩니다. 이는 특정 이용자를 겨냥한 제재가 아니라 서비스 운영 파라미터이므로 아래의 사전 통지·소명 절차 대상이 아니며, 정상적인 사람의 이용 속도에서는 도달하지 않는 수준으로 설정합니다. 일시적으로 이에 도달한 경우 이용이 차단되는 것이 아니라 잠시 후 다시 시도할 수 있다는 안내가 표시됩니다. We operate uniform, always-on technical safeguards — per-interval request limits, duplicate-execution prevention, and concurrency limits on generation jobs. These are operating parameters applied equally to all users, not user-specific sanctions, and therefore fall outside the notice-and-cure process below.
        </p>
        <p>
          비정상 이용이란 직전 30일간 이용자 1인의 서비스 이용 횟수가 같은 기간 전체 이용자 평균 이용 횟수의 10배 이상에 해당하면서, 동시에 다음 각 호 중 하나 이상의 사정이 객관적 자료로 확인되는 경우를 말합니다. 단순히 이용 횟수가 많다는 사정만으로는 비정상 이용으로 판단하지 않습니다. (1) 매크로, 스크립트, 봇 등 자동화 수단을 이용한 서비스 호출이 로그로 확인되는 경우 (2) 사람의 직접 조작으로는 도달하기 어려운 균일하고 반복적인 시간 간격으로 요청이 지속되는 경우 (3) 동일 계정으로 짧은 시간 내 다수의 IP 주소 또는 기기에서 반복 접속이 발생하는 경우 (4) 1인 이용자용 계정을 제3자와 공유·대여하여 다수인이 이용함으로써 제1호부터 제3호에 준하는 이상 트래픽이 발생하는 경우. Abnormal use means account activity at least 10 times the average per-user volume over the trailing 30 days, combined with objective evidence such as automation tools, bot-like request intervals, abnormal concurrent access from multiple IPs or devices, or account sharing — high volume alone is not sufficient.
        </p>
        <p>
          회사는 비정상 이용이 확인된 이용자에게 판단 근거와 시정 요청 사항을 이메일 또는 앱 내 알림으로 통지하고, 통지일로부터 7일 이상의 기간을 정하여 소명 기회를 부여합니다. 소명이 없거나 소명 후에도 비정상 이용이 반복되는 경우, 회사는 계약을 즉시 해지하지 않고 먼저 해당 기능의 이용 속도 제한 등 최소한의 조치를 시행합니다. 제한 조치 이후에도 비정상 이용이 반복·지속되어 정상적인 계약 목적 달성이 어려운 경우에 한하여, 7일 이상의 기간을 정한 시정 최고 후에도 시정되지 않으면 이용계약의 전부 또는 일부를 해지할 수 있습니다. Before any restriction, we notify the account holder of the basis for our determination and provide at least 7 days to respond. We apply rate-limiting or partial feature restriction before considering termination, and termination follows a further cure notice of at least 7 days.
        </p>
        <p>
          이용자는 경고, 제한 또는 해지 통지를 받은 날로부터 14일 이내에 고객센터를 통해 이의를 제기하고 소명자료를 제출할 수 있으며, 회사는 접수일로부터 5영업일 이내 검토 결과를 통지합니다. You may appeal any warning, restriction, or termination within 14 days of notice; we respond within 5 business days.
        </p>
        <p>
          이의제기 결과 정당한 사유 없는 제한으로 확인되는 경우, 회사는 지체 없이 제한을 해제하고 제한 기간에 상응하는 이용권 기간 연장 또는 아래 환불 및 청약철회 안내에 따른 부분·전액 환불 등으로 보상합니다. If a restriction is found unjustified, we promptly lift it and compensate the user via pass-period extension or refund under the Refund and Withdrawal section.
        </p>
      </>
    ),
  },
  {
    id: "intellectual-property",
    heading: "8. 지식재산권 / Intellectual Property",
    body: (
      <p>
        서비스와 관련된 텍스트, 디자인, 코드, 데이터 구성요소 등 일체의 권리는 Code Destiny 또는 정당한 권리자에게 귀속됩니다. You may not reproduce, distribute, or commercially exploit content without permission unless allowed by law.
      </p>
    ),
  },
  {
    id: "limitations",
    heading: "9. 서비스 성격 및 한계 / Nature and Limitations",
    body: (
      <p>
        운세/타로 결과는 오락 및 참고 목적의 정보이며, 법률/의료/투자/세무 등 전문 자문을 대체하지 않습니다. Fortune interpretations are informational entertainment content and do not guarantee outcomes. 특히 의료적 진단/치료 결과, 법률 분쟁 또는 형사 사건의 결과, 투자 수익 또는 손실 회피를 보장하지 않습니다. In particular, we do not guarantee medical outcomes, legal dispute or criminal case results, or investment returns.
      </p>
    ),
  },
  {
    id: "disclaimer",
    heading: "10. 면책 / Disclaimer",
    body: (
      <p>
        회사는 천재지변, 통신장애, 플랫폼/브라우저 문제, 제3자 서비스 중단 등 불가항력 사유로 인한 손해에 대해 책임을 지지 않습니다. We do not warrant uninterrupted, error-free service at all times.
      </p>
    ),
  },
  {
    id: "liability",
    heading: "11. 책임 제한 / Limitation of Liability",
    body: (
      <p>
        관련 법령이 허용하는 최대 범위 내에서 회사의 책임은 제한되며, 간접손해/특별손해/결과적 손해에 대한 책임은 배제될 수 있습니다. Nothing in these Terms excludes liability that cannot be excluded under applicable law.
      </p>
    ),
  },
  {
    id: "refund-policy",
    heading: "12. 환불 및 청약철회 안내 / Refund and Withdrawal Guide",
    body: (
      <>
        <p>
          Code Destiny의 유료 결제 상품은 이용권과 상품별 원화 단건 결제입니다. 월정석은 이용권 또는 이벤트로 지급되는 보너스 혜택이며 별도 구매·충전 상품이 아니므로 현금 환불 대상 결제 상품으로 보지 않습니다.
        </p>
        <p>
          <strong>재화 등의 공급시기: 모든 유료 서비스는 결제(대금 지급)가 완료되어 승인이 확인되는 즉시 제공됩니다.</strong> 별도의 배송 절차 없이 결제 승인 시점부터 서비스 이용이 시작되며, 이용권 역시 결제 검증이 완료된 시각부터 즉시 적용됩니다. Supply timing: all paid services are provided immediately upon confirmed payment approval, with no separate delivery step; the pass likewise takes effect immediately once payment is verified.
        </p>
        <p>
          월정석은 <strong>각 지급분이 지급된 날로부터 30일간만 유효</strong>하며, 그 기간 내에 사용하지 않은 지급분은 자동으로 소멸합니다. 여러 번 나눠 지급받은 월정석은 각 지급분이 자기 지급일을 기준으로 개별 만료하고, 사용 시에는 먼저 만료되는(오래된) 지급분부터 차감됩니다. 소멸된 월정석은 복구되지 않으며 현금 환불 대상이 아닙니다.
        </p>
        <p>
          이용권은 서버 결제 검증 성공 시각부터 별도 이용 기간 없이 유지되는 일회성 디지털 이용권입니다. 자동결제 상품이 아니며, 상담 한도를 다 써도 라이트 운세는 계속 이용할 수 있고 대표 상담을 더 이용하려면 사용자가 직접 다시 구매해야 합니다. 라이트 운세를 이용한 이용권은 자동으로 환불되지 않으며, 고객센터에서 이용 내역을 확인한 뒤 처리합니다.
        </p>
        <p>
          이용권 또는 단건 결제 상품은 결제일 또는 계약내용을 받은 날부터 7일 이내 청약철회 요청이 가능합니다. 다만 콘텐츠 생성, PDF 렌더링, 유료 리딩 열람, 이용권 혜택 사용 등 디지털콘텐츠 또는 유료 서비스 제공이 개시된 경우에는 제공이 개시된 부분에 대한 청약철회가 제한될 수 있습니다.
        </p>
        <p>
          결제 완료 전에는 언제든 취소할 수 있습니다. 결제 완료 후에도 결과 생성, PDF 렌더링, 유료 리딩 열람, 이용권 혜택 사용이 시작되지 않았다면 고객센터에서 환불을 요청할 수 있습니다.
        </p>
        <p>
          개인 맞춤형 디지털 콘텐츠가 생성되었거나 결과 열람, PDF 렌더링, 유료 리딩 제공, 이용권 혜택 사용이 시작된 경우에는 디지털 콘텐츠 특성상 단순 변심 환불이 제한될 수 있습니다.
        </p>
        <p>
          이용권을 사용한 뒤 중도 해지를 요청하는 경우에는 이미 사용한 상담 한도, 이용한 유료 기능, 지급·사용된 혜택을 확인한 뒤 법령상 환급 대상이 되는 미제공 부분이 있을 때 결제수단으로 환급합니다.
        </p>
        <p>
          결제 후 결과가 제공되지 않았거나 시스템 오류로 정상 이용이 불가능한 경우에는 장애 내역 확인 후 재생성, 이용 기간 조정, 부분 환불 또는 전액 환불 중 적절한 방식으로 처리합니다.
        </p>
        <p>
          동일 상품의 중복 결제 또는 결제 오류가 확인된 경우에는 결제수단과 결제대행사 정책에 따라 중복 결제분을 환불 처리합니다.
        </p>
        <p>
          표시·광고 내용과 다르거나 계약내용과 다르게 이행된 경우에는 공급받은 날부터 3개월 이내, 그 사실을 안 날 또는 알 수 있었던 날부터 30일 이내 청약철회를 요청할 수 있습니다.
        </p>
        <p>
          환불 요청은 결제자 본인 확인 후 접수하며, 청약철회 또는 환급 대상임이 확인되면 관련 법령에 따라 3영업일 이내 결제 취소 또는 환급 절차를 진행합니다. 실제 카드사·결제대행사 반영 시점은 결제수단별 정책에 따라 달라질 수 있습니다. 환불 문의: {SUPPORT_EMAIL}
        </p>
        <p>
          회사는 분쟁 예방과 법령 준수를 위해 확인 시각, 콘텐츠 식별 정보, 계정 식별자, 접속 기록 등 필요한 범위의 로그를 보관할 수 있습니다.
        </p>
      </>
    ),
  },
  {
    id: "free-trial",
    heading: "13. 무료 체험 및 유료 이용권 이용 / Free Trial and Paid Pass Use",
    body: (
      <>
        <p>
          무료 체험 기간 중이라도 멤버십 전용 콘텐츠를 열람하여 서비스 이용이 개시된 경우, 이후 동일 콘텐츠 또는 유료 이용권에 대한 단순 변심 환불은 제한될 수 있습니다. If service use starts during the free trial, withdrawal for the same digital content or paid pass may be restricted.
        </p>
        <p>
          이용권 종류, 결제 금액, 상담 한도, 자동결제 여부와 환불 조건은 결제 화면에 고지되며, 이용자는 결제 완료 전 이를 확인할 책임이 있습니다.
        </p>
        <p>다만 강행규정에 따라 환불이 필요한 경우에는 관계 법령 및 결제대행사 정책에 따라 처리합니다.</p>
      </>
    ),
  },
  {
    id: "changes",
    heading: "14. 약관 변경 / Changes to Terms",
    body: (
      <p>
        약관이 변경될 경우 시행일과 주요 변경사항을 서비스 내 공지합니다. 변경 후 서비스를 계속 이용하면 개정 약관에 동의한 것으로 간주됩니다. Material changes will be announced with a reasonable prior notice period when required.
      </p>
    ),
  },
  {
    id: "governing-law",
    heading: "15. 준거법 및 관할 / Governing Law and Jurisdiction",
    body: (
      <p>
        본 약관은 대한민국 법령을 준거법으로 하며, 관련 분쟁은 관련 법령에 따른 관할 법원에 제기합니다. These Terms are governed by the laws of the Republic of Korea.
      </p>
    ),
  },
  {
    id: "contact",
    heading: "16. 문의 / Contact",
    body: (
      <p>
        서비스명: Code Destiny
        <br />
        사이트: https://code-destiny.com
        <br />
        운영자: {OPERATOR_NAME}
        <br />
        약관 문의: {SUPPORT_EMAIL}
        <br />
        Terms inquiries: {SUPPORT_EMAIL}
      </p>
    ),
  },
];

// 약관 페이지 상단의 개정 안내. 사이트 전체 공지 기능이 없어 이 블록과 홈 이용권 배너의 링크로 공지한다.
export function TermsRevisionNotice() {
  return (
    <aside id="terms-revision" className="policy-doc__note policy-doc__note--lead" aria-label="약관 개정 안내">
      <strong>약관 개정 안내 · 시행일 {TERMS_EFFECTIVE_DATE}</strong>
      <br />
      이용권이 있으면 대표 상담을 제외한 라이트 운세를 횟수 제한 없이 이용할 수 있습니다.
      <br />
      상담 한도를 다 써도 이용권은 유지됩니다. 대표 상담을 더 이용하려면 이용권을 다시 구매합니다.
      <br />
      이용권 판매가와 상담 한도가 바뀌었습니다. 이미 구매한 이용권의 결제 금액과 상담 한도는 바뀌지 않습니다.
      <br />
      꿀단지 이용권은 건당 상한 이하의 영냥이 상담에도 쓸 수 있습니다. 영냥이 전용 이용권은 신규 판매를 마쳤고, 이미 구매한 이용권은 그대로 사용할 수 있습니다.
    </aside>
  );
}

export default function TermsContent() {
  return (
    <div className="policy-embed-body">
      <p className="policy-embed-date">
        시행일: {TERMS_EFFECTIVE_DATE} / Effective Date: {TERMS_EFFECTIVE_DATE}
      </p>

      {NEO_EDUCATION_POLICY.status === "effective" ? (
        <aside className="policy-doc__note" aria-label="네오의 별빛 진로 지도 부속정책 안내">
          <strong>네오의 별빛 진로 지도 · 부속정책 시행</strong>
          <p>이 상품의 자녀 정보 처리, 결과 제공, 취소·환급에는 부속정책({NEO_EDUCATION_POLICY.effectiveAt} 시행)을 함께 적용합니다. 현행 약관과 기존 구매 조건은 바뀌지 않습니다.</p>
          <Link href="/neo-education/policy/">부속정책 보기</Link>
        </aside>
      ) : (
        <aside className="policy-doc__note" aria-label="신규 상품 준비 안내">
          <strong>네오의 별빛 진로 지도 · 판매 준비 중</strong>
          <p>이 상품의 개인화 신청과 결제는 아직 열려 있지 않습니다. 자녀 정보 처리와 제공·환급에 관한 부속정책은 미시행 초안이며, 현행 약관과 기존 구매 조건을 변경하지 않습니다.</p>
          <Link href="/neo-education/policy/">신규 상품 부속정책 초안 보기</Link>
        </aside>
      )}

      {TERMS_SECTIONS.map((section) => (
        <section key={section.id} id={section.id} className="policy-embed-section">
          <h2 className="policy-embed-heading">{section.heading}</h2>
          {section.body}
        </section>
      ))}
    </div>
  );
}
