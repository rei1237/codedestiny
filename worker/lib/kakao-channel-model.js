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
// 카카오톡 '나에게 보내기'로 보낸다. 전화번호·카카오 id·질문·결과 본문은 저장하지 않는다.
// authorizing: 동의 화면에 가 있는 동안. consentId 는 동의 왕복 한 번에만 쓰고 지운다.
// requested: 동의를 받은 뒤. tokenCipher 는 그때 받은 카카오 메시지 권한(액세스 토큰)을 이 행에 묶어 암호화한 값이다.
//   🔴 발송·만료·회수로 닫을 때 tokenCipher 와 tokenExpiresAt 을 반드시 지운다.
const notice = new mongoose.Schema({
  _id: String,
  userId: String,
  source: String,
  recordId: String,
  status: { type: String, enum: ['authorizing', 'requested', 'sending', 'sent', 'skipped', 'failed'], default: 'requested' },
  consentId: String,
  consentExpiresAt: Date,
  recipientHash: String,
  tokenCipher: String,
  tokenExpiresAt: Date,
  reason: String,
  sentAt: Date,
}, { timestamps: true });
export const KakaoCompletionNotice = scopedModel(mongoose.models.KakaoCompletionNotice || mongoose.model('KakaoCompletionNotice', notice));
