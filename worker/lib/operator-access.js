import { scopeConnection } from "./db-scope-connection.js";
import mongoose from "mongoose";
import { AdminAuditLog, User } from './models.js';
import { connectDb } from './db.js';
import { createHttpError } from './http.js';

const core = ['admin.access', 'orders.read', 'audit.read', 'content.read', 'content.edit', 'content.publish', 'content.rollback'];
const review = ['results.read', 'results.review', 'results.recover'];
export function permissionsFor(env, actor) {
  if (!actor?.isAdmin) return [];
  const id = String(actor.userId || '');
  if (!['owner','jwt'].includes(actor.mode) || !/^[a-f0-9]{24}$/.test(id)
      || !String(env.RESULT_REVIEW_ADMIN_IDS || '').split(',').some(value => value.trim() === id)) return ['admin.access'];
  return env.RESULT_REVIEW_ENABLED === '1' ? [...core,...review] : [...core];
}
export function allowedWrite(request, upload = false) {
  if (request.method === 'GET') return true;
  const origin = request.headers.get('origin');
  if (!origin || ![new URL(request.url).origin, 'https://code-destiny.com', 'https://www.code-destiny.com'].includes(origin)) return false;
  const mime = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  return request.method === 'POST' && mime === (upload ? 'multipart/form-data' : 'application/json');
}
export async function findOperator(env) {
  const email = String(env.ADMIN_OWNER_EMAIL || '').trim().toLowerCase();
  const ids = String(env.RESULT_REVIEW_ADMIN_IDS || '').split(',').map(id=>id.trim()).filter(id=>/^[a-f0-9]{24}$/.test(id));
  if (!email || !ids.length) return null;
  await connectDb(env);
  // The existing users.email unique index stores normalized addresses.
  const user = await User.findOne({email,status:'active',withdrawnAt:null}).select('_id').lean();
  return user && ids.includes(String(user._id)) ? String(user._id) : null;
}
export async function newOperatorSession(env, seconds) {
  const uid = await findOperator(env);
  if (!uid) return {};
  const sid = crypto.randomUUID();
  await (scopeConnection() || mongoose.connection).db.collection('admin_operator_sessions').insertOne({_id:sid,uid,expiresAt:new Date(Date.now()+seconds*1000)});
  return {uid,sid};
}
export async function requireOperator(env,payload) {
  if (!payload?.uid || !payload.sid) throw createHttpError(401,'관리자 로그인이 필요합니다.');
  const uid = await findOperator(env);
  if (!uid || payload.uid !== uid) throw createHttpError(403,'운영 권한이 없습니다.');
  const session = await (scopeConnection() || mongoose.connection).db.collection('admin_operator_sessions').findOne({_id:payload.sid,uid,expiresAt:{$gt:new Date()}},{projection:{_id:1}});
  if (!session) throw createHttpError(401,'로그인 시간이 만료되었습니다.');
  return {mode:'owner',isAdmin:true,userId:uid};
}
export async function closeOperatorSession(env, payload) {
  if (!payload?.sid) return;
  await connectDb(env);
  await (scopeConnection() || mongoose.connection).db.collection('admin_operator_sessions').deleteOne({_id:payload.sid,uid:payload.uid});
}
export async function operatorHistory(env) {
  await connectDb(env);
  return AdminAuditLog.find({}).sort({createdAt:-1}).limit(100).select('action createdAt outcome actorUserId -_id').lean();
}
