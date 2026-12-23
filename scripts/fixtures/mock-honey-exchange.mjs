// Transaction snapshots are private until commit. All writes require the same session.
export function createHoneyExchangeFixture(balance = 16, creditBalance = 0, eventBalance = 0) {
  let committed = { balance, eventBalance, honeyEventLots: [], profileSubscription: { membershipCreditBalance: creditBalance }, spends: [], grants: [] };
  let tail = Promise.resolve();
  const sessionData = options => {
    if (!options?.session?.data) throw Error('transaction session required');
    return options.session.data;
  };
  const store = {
    transaction(run) {
      const result = tail.then(async () => {
        const session = { data: structuredClone(committed) };
        const receipt = await run(session);
        committed = session.data;
        return receipt;
      });
      tail = result.catch(() => {});
      return result;
    },
    wallets: {
      async findOne(filter, options) { const { balance, eventBalance } = sessionData(options); return { balance, eventBalance }; },
      async findOneAndUpdate(filter, update, options) {
        const data = sessionData(options);
        const field = filter.eventBalance ? 'eventBalance' : 'balance';
        if (data[field] < filter[field].$gte) return null;
        data[field] += update.$inc[field];
        return { balance: data.balance, eventBalance: data.eventBalance };
      },
    },
    users: {
      async findOne(filter, options) { const { profileSubscription, honeyEventLots } = sessionData(options); return { profileSubscription, honeyEventLots }; },
      async updateOne(filter, update, options) {
        const data = sessionData(options);
        if (update.$set.honeyEventLots) {
          data.honeyEventLots = update.$set.honeyEventLots;
          return { matchedCount: 1 };
        }
        const sub = data.profileSubscription;
        for (const [path, value] of Object.entries(update.$set)) sub[path.split('.')[1]] = value;
        for (const [path, value] of Object.entries(update.$inc)) {
          const key = path.split('.')[1]; sub[key] = (sub[key] || 0) + value;
        }
        return { matchedCount: 1 };
      },
    },
    ledgers: {
      async findOne({ _id }, options) { return sessionData(options).spends.find(row => row._id === _id); },
      async insertOne(row, options) { sessionData(options).spends.push(row); },
    },
    creditLedgers: { async insertOne(row, options) { sessionData(options).grants.push(row); } },
  };
  return { store, state: () => structuredClone(committed) };
}
