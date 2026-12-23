import { mongoose } from './db.js';
import { scopedModel } from './db-scope-connection.js';

// 채널 챗봇에서 웹으로 넘어오는 일회용 인계 코드. _id 는 코드의 sha256 이고 원문 코드는 저장하지 않는다.
// 봇 사용자 식별자·회원 번호·발화 원문은 담지 않는다. 담는 것은 어느 안내로 갈지(intent)뿐이다.
const handoff = new mongoose.Schema({
  _id: String,
  intent: String,
  usedAt: Date,
  expiresAt: Date,
}, { timestamps: true });
export const KakaoChannelHandoff = scopedModel(mongoose.models.KakaoChannelHandoff || mongoose.model('KakaoChannelHandoff', handoff));

// 완료 알림 신청 한 건. _id 는 `source:recordId` 라 주문 하나에 행이 하나뿐이고, 그래서 발송도 한 번뿐이다.
// 전화번호·질문·결과 본문은 저장하지 않는다. 수신 번호는 발송 순간 계정에서 읽는다.
const notice = new mongoose.Schema({
  _id: String,
  userId: String,
  source: String,
  recordId: String,
  status: { type: String, enum: ['requested', 'sending', 'sent', 'skipped', 'failed'], default: 'requested' },
  reason: String,
  sentAt: Date,
}, { timestamps: true });
export const KakaoCompletionNotice = scopedModel(mongoose.models.KakaoCompletionNotice || mongoose.model('KakaoCompletionNotice', notice));
