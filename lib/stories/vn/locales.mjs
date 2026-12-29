// The novel has its own language choice; it must not change consultation language.
export const NOVEL_LOCALES = Object.freeze(['ko', 'en', 'ja', 'zh-CN', 'zh-TW']);
export const NOVEL_LANGUAGE_LABELS = Object.freeze({
  ko: '한국어', en: 'English', ja: '日本語', 'zh-CN': '简体中文', 'zh-TW': '繁體中文',
});

export function resolveNovelLocale(value) {
  const tag = String(value || '').trim().toLowerCase().replaceAll('_', '-');
  const base = tag.split('-')[0];
  if (base === 'ko' || base === 'ja') return base;
  if (base === 'zh') return /(?:^|-)(?:hant|tw|hk|mo)(?:-|$)/.test(tag) ? 'zh-TW' : 'zh-CN';
  return 'en';
}

/** Keep this precedence in sync with requestedNovelLocale in the standalone player. */
export function preferredNovelLocale(browser) {
  const query = new URLSearchParams(browser.location.search);
  let saved, site, cookie;
  try {
    saved = browser.localStorage.getItem('cd:novel:language');
    site = browser.localStorage.getItem('cd_lang');
  } catch {}
  try {
    cookie = decodeURIComponent(browser.document.cookie.match(/(?:^|;\s*)cd_locale=([^;]*)/)?.[1] || '');
  } catch {}
  return resolveNovelLocale(query.get('novelLang') || saved || browser.__cdAppLanguage ||
    query.get('lang') || site || cookie || browser.navigator.language);
}

export function watchNovelLocale(browser, update) {
  const sync = () => update(preferredNovelLocale(browser));
  sync();
  const events = ['cd:locale-ready', 'languagechange', 'popstate', 'pageshow'];
  for (const event of events) browser.addEventListener(event, sync);
  return () => { for (const event of events) browser.removeEventListener(event, sync); };
}

export function chooseNovelLocale(browser, value) {
  if (!NOVEL_LOCALES.includes(value)) return;
  try { browser.localStorage.setItem('cd:novel:language', value); } catch {}
  const url = new URL(browser.location.href);
  url.searchParams.set('novelLang', value);
  browser.history.replaceState(null, '', url);
}

export function novelHref(href, locale) {
  if (!/^\/(?:stories|world|codedestiny-novel(?:\.html)?)(?:[/?#]|$)/.test(href)) return href;
  const url = new URL(href, 'https://novel.invalid');
  url.searchParams.set('novelLang', locale);
  return url.pathname + url.search + url.hash;
}

/** Leave the server title intact for Korean and restore it on in-place language changes. */
export function localizeNovelTitle(doc, locale, title) {
  const original = doc.title;
  if (locale !== 'ko') {
    const localized = title + ' | Code Destiny';
    doc.title = localized;
    return () => { if (doc.title === localized) doc.title = original; };
  }
  return undefined;
}
