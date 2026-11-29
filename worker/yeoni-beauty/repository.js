export const YEONI_BEAUTY_COLLECTION = 'yeoni_beauty_deliveries';

export function deleteYeoniBeautyAccountData(db, ownerId) {
  // The composite _id starts with the normalized owner and a colon. Restrict the indexed range as well.
  const owner = String(ownerId);
  return db.collection(YEONI_BEAUTY_COLLECTION).deleteMany({
    userId: ownerId,
    _id: { $gte: `${owner}:`, $lt: `${owner};` },
  }, { maxTimeMS: 8000 });
}

// Use the scoped DB and the existing ObjectId conversion at the composition root.
export function createYeoniBeautyMongoStore(db, toOwnerId) {
  const rows = db.collection(YEONI_BEAUTY_COLLECTION);
  const owned = (userId, orderId) => ({ _id: `${userId}:${orderId}`, userId: toOwnerId(userId) });

  return {
    read(userId, orderId) {
      return rows.findOne(owned(userId, orderId));
    },
    async insertOnce(userId, orderId, record) {
      const filter = owned(userId, orderId);
      try {
        return await rows.findOneAndUpdate(filter, { $setOnInsert: record }, { upsert: true, returnDocument: 'after' });
      } catch (error) {
        // A competing upsert can win the _id index. It owns the immutable input and result.
        if (error?.code !== 11000) throw error;
        const existing = await rows.findOne(filter);
        if (!existing) throw error;
        return existing;
      }
    },
    finishGeneration(userId, orderId, runId, changes) {
      return rows.findOneAndUpdate(
        { ...owned(userId, orderId), 'generation.runId': runId, 'delivery.state': 'generating' },
        { $set: changes },
        { returnDocument: 'after' },
      );
    },
    async deleteContent(userId, orderId, now) {
      const filter = owned(userId, orderId);
      const updated = await rows.findOneAndUpdate(
        { ...filter, 'delivery.state': { $ne: 'deleted' } },
        { $unset: { input: '', result: '', 'generation.plan': '' }, $set: { 'delivery.state': 'deleted', 'delivery.deletedAt': now } },
        { returnDocument: 'after', projection: { _id: 1 } },
      );
      return Boolean(updated || await rows.findOne({ ...filter, 'delivery.state': 'deleted' }, { projection: { _id: 1 } }));
    },
  };
}
