import { mongoose } from "./db.js";

// 접수와 같은 쓰기로 저장한다. 발송이 끝나면 해당 이벤트만 제거한다.
const pendingMail = new mongoose.Schema({
  eventId: { type: String, required: true },
  kind: { type: String, enum: ["new", "edit", "feedback"], required: true },
  occurredAt: { type: Date, required: true },
  dueAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  productName: String,
  rating: Number,
  status: String,
  category: String,
}, { _id: false });

export function addOperatorMail(schema) {
  schema.add({
    operatorMail: { type: [pendingMail], default: undefined, select: false },
    lastOperatorMail: {
      type: new mongoose.Schema({ eventId: String, at: Date, result: String }, { _id: false }),
      select: false,
    },
  });
  schema.index({ "operatorMail.dueAt": 1 }, { sparse: true });
}
