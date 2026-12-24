import { mongoose } from './db.js';
import { scopedModel } from './db-scope-connection.js';

// 카카오톡 '나에게 보내기' 요청 한 건. _id 는 요청 id(32 hex)이고 Mongo 기본 고유 색인만 쓴다.
// 카카오 토큰·결과 본문·질문은 여기에 저장하지 않는다. 링크 비밀값은 sha256 만 남긴다.
const schema = new mongoose.Schema({
  _id: String,
  userId: String,
  recipientHash: String,
  source: String,
  recordId: String,
  status: { type: String, enum: ['pending', 'sending', 'sent', 'failed'], default: 'pending' },
  failReason: String,
  linkHash: String,
  sentAt: Date,
  openedAt: Date,
  // pending 동안은 인가 왕복 시한, sent 뒤에는 링크 유효기간이다.
  expiresAt: Date,
}, { timestamps: true });

export const KakaoDeliveryRequest = scopedModel(mongoose.models.KakaoDeliveryRequest || mongoose.model('KakaoDeliveryRequest', schema));
