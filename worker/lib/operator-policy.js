// One Worker secret keeps the single operator's grant atomic. Never fall
// back to separate legacy bindings if the configured bundle is invalid.
export function operatorPolicy(env) {
  if (env.ADMIN_OPERATOR_CONFIG === undefined) return {
    email: String(env.ADMIN_OWNER_EMAIL || '').trim().toLowerCase(),
    ids: String(env.RESULT_REVIEW_ADMIN_IDS || '').split(',').map(id=>id.trim()).filter(id=>/^[a-f0-9]{24}$/.test(id)),
    enabled: env.RESULT_REVIEW_ENABLED === '1',
  };
  const denied={email:'',ids:[],enabled:false};
  try {
    const config=JSON.parse(env.ADMIN_OPERATOR_CONFIG);
    const email=String(config.ADMIN_OWNER_EMAIL||'').trim().toLowerCase();
    const id=config.RESULT_REVIEW_ADMIN_IDS;
    if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id) || !/^[^@\s]+@[^@\s]+$/.test(email)) return denied;
    return {email,ids:[id],enabled:config.RESULT_REVIEW_ENABLED==='1' && env.RESULT_REVIEW_ENABLED!=='0'};
  } catch { return denied; }
}
