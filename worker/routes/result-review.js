import { reviewProducts } from '../../lib/records/review-products.mjs';
import { RUNTIME_LOCALES as allowedLocales } from '../../lib/i18n/locale-normalize.js';
import { reviewStore, validReviewId } from '../lib/result-review-store.js';
import { maskedChapters, reviewChapters } from '../lib/result-review-body.js';
import { automaticReviewChapters } from '../lib/result-review-privacy.js';
import { connectDb } from '../lib/db.js';

const respond = (status,data = {}) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const productFor = id => reviewProducts.find(p => p.id === id);
const dateOnly = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
export async function resultReview(request, env, authorize, open = async () => {await connectDb(env); return reviewStore();}) {
  try {
    if (request.method !== 'GET') return respond(405);
    if (env.RESULT_REVIEW_ENABLED !== '1') return respond(403);
    const actor = await authorize(request,env);
    const grants = String(env.RESULT_REVIEW_ADMIN_IDS || '').split(',').map(id => id.trim());
    if (actor.mode !== 'jwt' || !actor.isAdmin || !/^[0-9a-f]{24}$/.test(actor.userId) || !grants.includes(actor.userId)) return respond(403);
    const url = new URL(request.url), q = url.searchParams;
    const pathname = url.pathname.replace(/\/$/,'');
    if (pathname === '/api/admin/result-review/detail') {
      const p = productFor(q.get('product')), id = q.get('id') || '';
      if (!p || !validReviewId(p,id)) return respond(404);
      const store = await open();
      const found = await store.detail(p,id);
      if (!found) return respond(404);
      const chapters = reviewChapters(p,found.row);
      const row = found.row;
      const decision = chapters?.length ? await store.decision(p.id,id) : null;
      const safe = decision == null ? automaticReviewChapters(chapters,row) :
        decision.approved === true ? maskedChapters(chapters,decision,row) : null;
      const locale = row.snapshot?.locale || row.result?.expertMeta?.locale || row.deliveryMeta?.locale ||
        row.locale || row.llmMeta?.locale || row.llmMeta?.resumeBody?.locale || row.llmMeta?.input?.locale;
      const version = row.result?.expertMeta?.promptVersion || row.llmMeta?.promptVersion;
      await store.audit(actor.userId,{product:p.id,id});
      return respond(200,{chapters:safe, reason:safe ? null : chapters?.length ? 'privacy' : 'unavailable',
        language:allowedLocales.includes(locale) ? locale : null, promptVersion:typeof version === 'string' && /^(?:fusion-expert\.)?v?\d{1,3}(?:\.\d{1,3}){0,3}$/.test(version) ? version : null,
        evidence:{library:true,saved:!!chapters?.length,mail:found.mailed,viewed:false}});
    }
    if (pathname !== '/api/admin/result-review') return respond(404);
    const brand = q.get('brand'), product = q.get('product'), from = q.get('from'), to = q.get('to');
    if ((brand && !['yn','ggul'].includes(brand)) || (product && !productFor(product)) ||
      (from && !dateOnly(from)) || (to && !dateOnly(to)) || (from && to && from>to)) return respond(400);
    const filters = [brand,product,from,to].join('|');
    let after = null;
    if (q.has('cursor')) {
      try {
        const raw = q.get('cursor');
        if (raw.length>512) return respond(400);
        after = JSON.parse(Buffer.from(raw,'base64url').toString());
        const p = productFor(after.product);
        if (!p || after.filters !== filters || !validReviewId(p,after.id) || new Date(after.date).toISOString() !== after.date) return respond(400);
      } catch { return respond(400); }
    }
    // Calendar filters are Korean service dates, including the full end date.
    const dates = {$type:'date'};
    if (from) dates.$gte = new Date(from+'T00:00:00+09:00');
    if (to) dates.$lt = new Date(Date.parse(to+'T00:00:00+09:00')+86400000);
    const store = await open();
    const {items,next} = await store.page(reviewProducts.filter(p=>(!brand || p.brand===brand) && (!product || p.id===product)),dates,after);
    await store.audit(actor.userId,{records:items.map(({product,id})=>({product,id}))});
    return respond(200,{items,next:next ? Buffer.from(JSON.stringify({...next,filters})).toString('base64url') : null});
  } catch (e) { return respond([401,403].includes(e?.status) ? e.status : 503); }
}
