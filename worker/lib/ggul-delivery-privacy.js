// Delivery inputs contain private consultation data and have no TTL. Remove
// them on account withdrawal; payment retention remains in the payment ledger.
export async function deleteGgulDeliveryAccountData(db, userId, options = {}) {
  for (const name of ['ggul_delivery_jobs', 'ggul_prepared_deliveries']) {
    await db.collection(name).deleteMany({ userId: String(userId) }, { maxTimeMS: 8000 });
  }
  const intents = options.intents || (await import('./models.js')).ServiceExecutionTransaction;
  await intents.deleteMany({ userId, status: 'awaiting_payment', executionKey: /^paid-intent:/, 'metadata.paidIntent': { $exists: true } });
}
