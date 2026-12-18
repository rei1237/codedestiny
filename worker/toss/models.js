import {mongoose} from '../lib/db.js';
import {scopedModel} from '../lib/db-scope-connection.js';
const model = (name, definition, options = {}) => scopedModel(mongoose.models[name] || mongoose.model(name,
  new mongoose.Schema(definition, {timestamps:true,...options})));

// Separate identity namespace: no synthetic email and no merging into web User.
export const TossIdentity = model('TossIdentity', {
  _id: String, ownerId: {type:mongoose.Schema.Types.ObjectId,required:true},
  encryptedKey: {type:mongoose.Schema.Types.Mixed,required:true},
  active: {type:Boolean,default:true}, revision: {type:Number,default:0},
  disconnectedAt: Date, unlinkPending: {type:Boolean,default:false},
  unlinkAttempts: {type:Number,default:0}, unlinkNextAttemptAt: Date, unlinkLeaseUntil: Date,
}, {collection:'toss_identities'});
export const TossSession = model('TossSession', {
  _id: String, identityId: {type:String,required:true}, revision: {type:Number,required:true},
  environment: {type:String,enum:['DEFAULT','SANDBOX'],required:true}, expiresAt: {type:Date,required:true},
}, {collection:'toss_sessions'});
export const TossPurchase = model('TossPurchase', {
  _id: String, identityId: {type:String,required:true}, ownerId: {type:mongoose.Schema.Types.ObjectId,required:true},
  sku: {type:String,required:true}, productId: {type:String,required:true},
  tarotFlowId: {type:String,default:''}, featureKey: {type:String,default:''}, executionId: {type:String,default:''},
  nativeService: {type:String,enum:['','guardian','sibyl','music','tea','nakshatra','geomancy','totem-basic','totem-deep','ziwei-deep','compass','yoga','human-design','codex','saju-compat','saju-compat-premium','neo','palm','mayi','naming','dream','heukwol','fusion','life-book','love-secret','astrology','vedic','ziwei','new-year','karma','maya','sukuyo','relationship','pet'],default:''},
  serviceId: {type:String,enum:['yeongnyangi','yeoni','neo'],default:'yeongnyangi'},
  approvedPriceKRW: {type:Number,required:true}, priceEvidence: {type:String,required:true},
  status: {type:String,enum:['PAYMENT_COMPLETED','PURCHASED','REFUNDED'],required:true},
  requestId: {type:String,default:null}, verifiedAt: {type:Date,required:true}, grantedAt: Date,
  reconcileAfter: Date, reconcileState: {type:String,enum:['checking','verified','retry','inactive']},
  // Forward-only: absent on legacy rows. Set once at first insert from purchaserMatched===true.
  buyerVerification: {type:String,enum:['PURCHASER_MATCHED']},
  commitMarker: String, environment: {type:String,enum:['DEFAULT','SANDBOX'],required:true},
}, {collection:'toss_purchases'});
// Each consultation is locked to at most one order using its existing unique request _id.
// Purchase _id is the platform orderId; there is no TTL on purchases or paid results.

// Original service input is immutable before purchase and retained for recovery.
// _id binds one account/environment/service/attempt to at most one paid order.
export const TossNativeConsultation = model('TossNativeConsultation', {
  _id:String,identityId:{type:String,required:true},ownerId:{type:mongoose.Schema.Types.ObjectId,required:true},
  environment:{type:String,enum:['DEFAULT','SANDBOX'],required:true},
  nativeService:{type:String,enum:['guardian','sibyl','music','tea','nakshatra','geomancy','totem-basic','totem-deep','ziwei-deep','compass','yoga','human-design','codex','saju-compat','saju-compat-premium','neo','palm','mayi','naming','dream','heukwol','fusion','life-book','love-secret','astrology','vedic','ziwei','new-year','karma','maya','sukuyo','relationship','pet'],required:true},
  requestId:{type:String,required:true},resultId:{type:String,required:true},
  featureKey:{type:String,required:true},inputHash:{type:String,required:true},
  input:{type:mongoose.Schema.Types.Mixed,required:true},
  generationStartedAt:{type:Date,default:null},recoveryNextAt:{type:Date,default:null},
  pricing:{type:mongoose.Schema.Types.Mixed,required:true},
  sku:{type:String,required:true},approvedPriceKRW:{type:Number,required:true},priceEvidence:{type:String,required:true},
  orderId:{type:String,default:null},status:{type:String,enum:['prepared','paid','refunded'],default:'prepared'},
  savedResult:{type:mongoose.Schema.Types.Mixed,default:null},
}, {collection:'toss_native_consultations'});
// autoIndex is disabled: provision and verify this index before enabling recovery.
TossNativeConsultation.schema.index(
  {identityId:1,ownerId:1,environment:1,sku:1,approvedPriceKRW:1,createdAt:-1,_id:-1},
  {name:'toss_maya_prepared_recovery_v1',partialFilterExpression:{nativeService:'maya',status:'prepared'}},
);
TossNativeConsultation.schema.index(
  {identityId:1,ownerId:1,environment:1,sku:1,approvedPriceKRW:1,createdAt:-1,_id:-1},
  {name:'toss_sukuyo_prepared_recovery_v1',partialFilterExpression:{nativeService:'sukuyo',status:'prepared'}},
);
TossNativeConsultation.schema.index(
  {nativeService:1,status:1,generationStartedAt:1,createdAt:1,recoveryNextAt:1},
  {name:'toss_relationship_bootstrap_v1',partialFilterExpression:{nativeService:'relationship',status:'paid'}},
);
