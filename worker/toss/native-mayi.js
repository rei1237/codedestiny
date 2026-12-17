import {createHash} from 'node:crypto';
import {MAYI_FEATURE, MAYI_PRICE_KRW} from '../../lib/toss-mayi-sale.mjs';
import {TossNativeConsultation} from './models.js';
import {nativeOwnerFilter, prepareNativeConsultation, verifiedIntent} from './native-tea.js';
import {TossError} from './policy.js';

const service = 'mayi', featureKey = MAYI_FEATURE;
const href = '/animal/physio/?';
const missing = () => new TossError('RESULT_NOT_FOUND', 404);

// Never accept a photo, landmark array, HTML or arbitrary nested reading data.
function readSections(sections) {
  const text = (s, limit) => typeof s === 'string' && s.trim() && s.length <= limit &&
    !/[<>\u0000]|data:|base64,|[a-zA-Z0-9+/]{100,}/i.test(s);
  if (!Array.isArray(sections) || sections.length !== 6 || sections.some(row =>
    !row || Object.keys(row).length !== 2 || !text(row.title, 120) || !text(row.body, 3000))) {
    throw new TossError('INVALID_MAYI_REPORT', 400);
  }
  return sections.map(({title, body}) => ({title, body}));
}

export async function prepareNativeMayi(env, auth, input, orderId) {
  if (!/^mayi-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(input?.requestId || '') ||
      Object.keys(input).length !== 2) throw new TossError('INVALID_MAYI_REPORT', 400);
  const sections = readSections(input.sections);
  const pricing = {amountKRW: MAYI_PRICE_KRW};

  const inputHash = createHash('sha256').update(JSON.stringify(sections)).digest('hex');
  const contract = {requestId: input.requestId, resultId: input.requestId, inputHash, featureKey, pricing};
  return prepareNativeConsultation(env, auth, {sections}, orderId, contract, service);
}

async function ownedReport(env, auth, id, orderId) {
  const filter = {...nativeOwnerFilter(auth, service), featureKey, _id: id};
  if (orderId) filter.orderId = orderId;
  const intent = await TossNativeConsultation.findOne(filter).lean();
  await verifiedIntent(env, auth, intent);
  return readSections(intent.input.sections);
}

export async function readNativeMayi(env, auth, id) {
  return {sections: await ownedReport(env, auth, id)};
}

export async function mayiLibraryItem(env, auth, purchase) {
  if (purchase.nativeService !== service || purchase.featureKey !== featureKey || purchase.identityId !== auth._id ||
      String(purchase.ownerId) !== String(auth.ownerId) || purchase.environment !== auth.environment) throw missing();
  if (purchase.status === 'REFUNDED') throw new TossError('ORDER_REFUNDED', 409);
  if (!purchase.requestId) return {state: 'UNASSIGNED', href: href + 'orderId=' + encodeURIComponent(purchase._id)};
  await ownedReport(env, auth, purchase.requestId, purchase._id);
  return {state: 'COMPLETED', resultId: purchase.requestId, question: '연이의 마의상법 심층 관상',
    href: href + 'intentId=' + purchase.requestId};
}
