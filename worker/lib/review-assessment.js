import { ggulDeliveryLink } from './ggul-delivery-status.js';
import { savedRecordPath } from '../../lib/records/service-registry.js';

// Read-only judgement. A payment, a stored response and a customer view are separate events.
export const reviewStates = ['미검수','검수 중','검수 완료','추가 확인 필요','내용 누락','결과 품질 문제','고객 열람 문제','복구 필요','복구 완료'];
export const filters = ['paid','completed','generating','delayed','failed','missing','available','pending','reviewed','recover','partial','blocked','refunded','recovered'];
export const kstDate = date => date && Number.isFinite(+new Date(date)) ? new Date(+new Date(date) + 32400000).toISOString().slice(0,10) : null;
export const safeKey = value => /^[A-Za-z0-9:_./-]{1,180}$/.test(String(value || '')) ? String(value) : '';
export const reject = (status=400) => { throw Object.assign(new Error('REVIEW_REQUEST'), { reviewStatus:status }); };

export function checkChapters(chapters, expected = null) {
  const seen = new Set(), paragraphs = new Set();
  const count = Math.max(chapters?.length || 0, expected || 0);
  return Array.from({length: Math.min(count, 300)}, (_,i) => {
    const chapter = chapters?.[i], issues = [];
    const lines = chapter?.paragraphs || [];
    const text = lines.join('\n').trim();
    if (!chapter) issues.push('필수 장 누락');
    else if (!text && !chapter.title) issues.push('빈 장');
    if (/\b(?:undefined|null|NaN|TypeError|SyntaxError|ReferenceError|Internal Server Error)\b|\{\{[^}]+\}\}|\$\{[^}]+\}/i.test(text)) issues.push('내부 오류 또는 미치환 변수');
    if (/^\s*[{[]/.test(text) && /"[\w-]+":/.test(text)) {
      try { JSON.parse(text); } catch { issues.push('잘못된 JSON'); }
    }
    const confirmed = issues.length > 0;
    if (text && seen.has(text)) issues.push('같은 장 반복 의심');
    if (text) seen.add(text);
    for (const line of lines) {
      if (line.length > 60 && paragraphs.has(line.trim()) && !issues.includes('같은 문단 반복 의심')) issues.push('같은 문단 반복 의심');
      paragraphs.add(line.trim());
    }
    if (/[,，:…(\[]$/.test(text)) issues.push('문장 중단 의심');
    return {title:chapter?.title || String(i + 1) + '장', status:confirmed ? '오류' : issues.length ? '확인 필요' : '정상', issues};
  });
}

// DeliveryProgress sends this signal on a click, before navigation. It does
// not establish that the viewer rendered the result or that anyone read it.
function confirmedOpenRequest(p,m,now) {
  const {job,row,user,source,recordId,prepared}=m;
  if (!(job?.lastViewedAt instanceof Date) || !(job.completedAt instanceof Date) ||
      job.status!=='completed' || !m.jobId || job._id!==m.jobId || !p.delivery || p.delivery!==job.service ||
      job.userId!==p.userId || String(user?._id)!==p.userId || user.status!=='active' || user.withdrawnAt ||
      String(row?.userId)!==p.userId || !recordId || job.recordId!==recordId || String(row[source.idField])!==recordId ||
      p.source.id!==source.id || ggulDeliveryLink(job).href!==savedRecordPath(source.id,recordId) ||
      m.conflict || m.missingGrant || row.storageFailed || !p.date) return null;
  if ((p.preparedId || prepared) && (prepared?.state!=='admitted' || prepared._id!==p.preparedId ||
      prepared.resultRecordId!==recordId || prepared.service!==p.delivery || prepared.userId!==p.userId ||
      prepared.featureKey!==p.featureKey || prepared.requestId!==p.requestId)) return null;
  const opened=+job.lastViewedAt;
  const milestones=[p.date,job.createdAt,job.completedAt,row.createdAt,row.completedAt,
    row.llmMeta?.completedAt,row.generatedAt,m.review?.recovery?.at].filter(value=>value!=null);
  if (!Number.isFinite(opened) || opened>now || !milestones.every(value=>{
    const at=+new Date(value);
    return Number.isFinite(at) && at>0 && at<=opened;
  })) return null;
  return job.lastViewedAt;
}

export function assess(purchase, matched, now = Date.now()) {
  const {source, row, job, prepared, conflict, review, user} = matched;
  const issues = [];
  const settled = purchase.payment === '결제 완료';
  const cancelled = ['취소','부분 취소','환불'].includes(purchase.payment);
  const stage = String(row?.state || row?.premiumStatus || row?.generationStatus || row?.status || '').toLowerCase();
  const refund = row?.refundStatus || row?.llmMeta?.deliveryRefund?.status || row?.generationCheckpoint?.deliveryRefund?.status;
  const revoked = cancelled || purchase.removed || !!(row?.anonymizedAt || row?.erasedAt || row?.archivedAt || row?.removedAt ||
    row?.refundedAt || row?.withdrawnAt || row?.refundRequestedAt || row?.refundLock || row?.revokedAt || row?.deletedAt || user?.withdrawnAt || row?.passRefund?.refundedAt || row?.billingRefund?.refundedAt ||
    job?.status === 'cancelled' || ['refunded','cancelled','revoked','refund_pending','refund_review'].includes(stage) ||
    (refund && !['none','not_requested'].includes(refund)));
  const partial = stage === 'partial' || row?.stage === 1 || (row?.expected > 0 && row.actual < row.expected && (row.actual > 0 || stage === 'completed')) || row?.incomplete;
  const stored = !!row?.hasBody && !conflict;
  const completed = stored && !partial && (['completed','success','delivered'].includes(stage) || row?.deliveryStatus === 'delivered');
  const failed = !completed && (['generation_failed','failed','fortune_failed','abandoned'].includes(stage) ||
    job?.status === 'review_required' || prepared?.state === 'review_required' || purchase.dispatch === 'review_required');
  const missing = !revoked && settled && !conflict && (!row && !prepared && !job ||
    !stored && (stage === 'completed' || job?.status === 'completed' || prepared?.state === 'admitted' && !row));
  const at = job?.lastProgressAt || row?.updatedAt || prepared?.updatedAt || purchase.date;
  const delayed = settled && !revoked && !completed && !failed && !conflict && now - +new Date(at) >= 3600000;
  if (conflict) issues.push(conflict);
  if (revoked && !cancelled) issues.push('환불·삭제 또는 이용 제한 확인');
  if (partial) issues.push('일부 장 누락 의심');
  if (missing) issues.push(row ? '결과 본문 저장 확인 필요' : '구매에 연결된 결과 없음');
  if (failed) issues.push(!row ? '상담 접수 실패' : job?.status === 'review_required' ? '생성 작업 중단' : '상담 생성 실패');
  if (delayed) issues.push('1시간 이상 진행 기록 없음');
  if (matched.missingGrant && settled && !revoked) issues.push('단건 구매 열람 권한 기록 누락');
  else if (completed && !matched.accessEvidence) issues.push('고객 열람 권한 확인 필요');
  if (completed && !matched.library) issues.push('보관함 연결 확인 필요');
  if (completed && prepared && !prepared.resultRecordId) issues.push('결과 연결 누락');
  if (completed && job && job.status !== 'completed') issues.push('생성 작업 상태 불일치');
  const available = !!(settled && !revoked && completed && matched.library && user && matched.accessEvidence);
  const openRequestedAt=available ? confirmedOpenRequest(purchase,matched,now) : null;
  const status = review?.status || '미검수';
  const generation = conflict ? '확인 필요' : completed ? '생성 완료' : failed ? '생성 실패' : partial ? '일부 생성' :
    !row && !job && !prepared ? '생성 요청 전' : !row || ['queued','paid','pending','created'].includes(stage) ? '생성 대기' : '생성 중';
  const storage = conflict || !row && (job || prepared?.resultRecordId) ? '연결 누락' : stored ? '저장 완료' :
    row?.storageFailed ? '저장 실패' : '미저장';
  const access = revoked || !settled || missing || failed ? '열람 불가' : available ? '열람 가능' : '확인 필요';
  const today = kstDate(now);
  const flags = {
    paid:settled && kstDate(purchase.date) === today,
    completed:completed && kstDate(row?.completedAt || job?.completedAt || row?.llmMeta?.completedAt || row?.generatedAt) === today,
    generating:['생성 중','생성 대기','일부 생성'].includes(generation) && settled && !revoked,
    delayed, failed, missing, available, pending:status === '미검수', reviewed:status === '검수 완료',
    recover:settled && !revoked && (!!issues.length || status === '복구 필요'), partial:!!partial, blocked:access === '열람 불가',
    refunded:cancelled, recovered:status === '복구 완료'
  };
  const item = {
    id:purchase.id, orderId:purchase.orderId, customer:'회원 · ' + purchase.userId.slice(-4).padStart(4,'*'),
    service:purchase.service, featureKey:purchase.featureKey, master:purchase.master, paidAt:purchase.date,
    amount:purchase.amount, method:purchase.method, payment:purchase.payment, generation, storage, access,
    viewed:openRequestedAt ? '결과 열기 요청 확인 · 본문 열람 미확인' : '열람 여부 미확인', review:status, issues,
    resultId:safeKey(row?._id) || null, product:matched.product || null, source:source?.id || null
  };
  return {item,flags,revoked,stored,completed,settled,openRequestedAt};
}

export function queryOptions(body, now=Date.now()) {
  const text = (v, max) => v == null ? '' : typeof v === 'string' && v.length <= max ? v.trim() : reject();
  const q = text(body.q,180), service = text(body.service,120), master = text(body.master,60);
  const filter = text(body.filter,28), sort = text(body.sort,20) || 'latest';
  const from = text(body.from,10) || kstDate(now - 29 * 86400000);
  const to = text(body.to,10) || kstDate(now);
  if (![from,to].every(v => /^\d{4}-\d{2}-\d{2}$/.test(v) && kstDate(v) === v) ||
      from > to || Date.parse(to) - Date.parse(from) >= 93 * 86400000 ||
      filter && !filters.includes(filter) || !['latest','oldest','problem','delay','pending'].includes(sort)) reject();
  const token = text(body.cursor,760);
  const [cursor,time,edgeId,extra] = token.split('|');
  const edge = time ? {time:Number(time),id:edgeId} : null;
  if (extra != null || edge && (!Number.isSafeInteger(edge.time) || !/^(?:pay|pass|moon|toss):[A-Za-z0-9._:-]{1,180}$/.test(edge.id || ''))) reject();
  if (cursor && !/^(?:pay|pass|moon|toss):[A-Za-z0-9._:-]{1,180}$/.test(cursor)) reject();
  return {q,service,master,filter,sort,cursor,edge,dates:{$gte:new Date(from+'T00:00:00+09:00'),$lt:new Date(+new Date(to+'T00:00:00+09:00')+86400000)}};
}

export function page(items, options, truncated) {
  const services = [...new Set(items.map(x=>x.item.service))].sort();
  const masters = [...new Set(items.flatMap(x=>x.item.master.split(' · ')))].sort();
  const scoped = items.filter(({item}) => (!options.service || item.service === options.service) && (!options.master || item.master.split(' · ').includes(options.master)));
  const counts = Object.fromEntries(filters.map(f=>[f,scoped.filter(x=>x.flags[f]).length]));
  const sorted = scoped.filter(x=>!options.filter || x.flags[options.filter]);
  const priority = x => Number(options.sort === 'problem' ? x.flags.recover : options.sort === 'delay' ? x.flags.delayed : options.sort === 'pending' && x.flags.pending);
  sorted.sort((a,b)=>priority(b)-priority(a) || (options.sort === 'oldest' ? 1 : -1)*(+new Date(a.item.paidAt)- +new Date(b.item.paidAt)) || a.item.id.localeCompare(b.item.id));
  const start = options.cursor ? sorted.findIndex(x=>x.item.id === options.cursor)+1 : 0;
  if (options.cursor && !start) reject(409);
  const rows = sorted.slice(start,start+20).map(x=>x.item);
  return {items:rows,next:sorted.length > start+20 ? rows.at(-1).id : null,counts,services,masters,truncated};
}
