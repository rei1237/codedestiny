import { trustRoutes } from "../../lib/i18n/public-trust-copy.mjs";
import { generatePageMetadata } from "../../lib/generate-page-metadata";
import ContactUsPage from "../contact-us/page";

const CONTACT_PAGE_TEXT_TRANSLATIONS = {
  ko: {
    title: "고객센터 | 꿀꿀 운세 · 영냥이",
    description: "꿀꿀 운세와 영냥이 고객센터입니다. 버그 제보실에서 오류를 알리고, 이용·결제·개인정보 문의는 채널톡이나 이메일로 남겨주세요.",
    keywords: ["Contact", "문의하기", "꿀꿀운세"],
  },
  en: {
    title: "Contact | 꿀꿀 운세",
    description: "Leave a service inquiry for 꿀꿀운세 through the email form.",
    keywords: ["Contact", "Support", "꿀꿀운세"],
  },
  ja: {
    title: "お問い合わせ | 꿀꿀 운세",
    description: "メールフォームから꿀꿀운세へのサービスお問い合わせを送信できます。",
    keywords: ["お問い合わせ", "サポート", "꿀꿀운세"],
  },
};

export function generateMetadata() {
  const copy = CONTACT_PAGE_TEXT_TRANSLATIONS.ko;
  return generatePageMetadata({
    path: "/contact",
    hreflangPaths: trustRoutes("contact"),
    title: copy.title,
    description: copy.description,
    keywords: copy.keywords,
  });
}

export default function ContactPage() {
  return <ContactUsPage />;
}
