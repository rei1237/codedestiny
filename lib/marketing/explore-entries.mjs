// Only resolve a second destination on the server. The catalogue remains authoritative
// for the direct link, product, price and availability. Never ship the manifests as page props.
import { editions } from './consultation-editions.mjs';
import { getCatalogItem } from '../catalog/product-catalog.mjs';
import { buildCheckoutPlan } from '../catalog/checkout-adapters.mjs';

const featureGuides = new Set([
  'fortune-chat', 'tarot-reunion', 'tarot-mindscan', 'nakshatra-compat', 'destiny-compass',
  'tarot-ijik', 'karma-destiny-ai', 'saju-guardian', 'tarot-celestial-harmony', 'nakshatra-muhurta',
  'saju', 'tarot', 'ziwei', 'sukuyo', 'vedic', 'astrology', 'human-design', 'nakshatra',
  'maya', 'daily-fortune', 'palm-reading', 'physiognomy', 'dream', 'psychotest', 'manse',
  'animal-destiny', 'ifa-oracle', 'neville-meditation', 'yoga-guru', 'tarot-numerology',
  'tarot-crystal-soul', 'stonehenge-runes', 'nakshatra-ai', 'nakshatra-vvip-codex',
  'omikuji', 'luck-sync-diary', 'olympus-oracle', 'sukuyo-compatibility-ai',
  'destiny-meeting-place', 'ziwei-ai', 'astrology-ai', 'vedic-ai', 'cosmic-soul-meditation',
  'tarot-prompt-maker',
]);

const clean = href => href.replace(/\/$/, '');

function sameFeature(card, detail) {
  if (!detail || detail.slug !== card.id || detail.verification !== 'verified') return false;
  if (card.fk && detail.featureKey && card.fk !== detail.featureKey) return false;
  if ((!card.fk || !detail.featureKey) && !['free', 'start', 'mostly'].includes(card.now.k)) return false;
  if (clean(card.href) === clean(detail.href) || detail.aliases.includes(card.href)) return true;
  // Some tools have a named launch action in the Korean home shell. Check the
  // entire action URL, never the shared /ggulggul/ pathname by itself.
  const action = /^\/ggulggul\/\?action=(\w+)$/.exec(card.href)?.[1];
  return Boolean(action && detail.aliases.includes(action));
}

function entryFor(card, details) {
  if (card.read || !card.href || !card.id) return;
  const { id } = card;
  if (featureGuides.has(id)) {
    const detail = details[id];
    if (!sameFeature(card, detail)) return;
    return { href: '/features/' + id + '/', title: detail.headline, intro: detail.description, art: detail.heroVariants };
  }
  const edition = editions[id];
  if (!edition || !card.fk || card.href === '/consultations/' + id + '/') return;
  const item = getCatalogItem(id);
  if (!item) return;
  const plan = buildCheckoutPlan(item);
  const target = id === 'new-year-2027' ? card.href + '?year=2027' : card.href;
  if (!plan.href || plan.productId !== card.fk || plan.href !== target) return;
  const art = details[edition.art]?.heroVariants || [320, 640].map(width => ({
    src: '/images/service-introductions/' + edition.art + '-' + width + '.webp', width,
  }));
  return { href: '/consultations/' + id + '/', title: edition.title, intro: edition.intro, art };
}

export function addExploreEntries(cards, details, { locale, app }) {
  if (locale !== 'ko' || app) return cards;
  return cards.map(card => {
    const entry = entryFor(card, details);
    if (!entry?.title || !entry.intro || !entry.art?.length) return card;
    return { ...card, entry };
  });
}
