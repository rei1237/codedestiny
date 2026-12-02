// Transaction snapshots are private until commit. All writes require the same session.
export function createHoneyExchangeFixture(balance = 16, creditBalance = 0) {
  let committed = { balance, profileSubscription: { membershipCreditBalance: creditBalance }, spends: [], grants: [] };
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
      async findOne(filter, options) { return { balance: sessionData(options).balance }; },
      async findOneAndUpdate(filter, update, options) {
        const data = sessionData(options);
        if (data.balance < filter.balance.$gte) return null;
        data.balance += update.$inc.balance;
        return { balance: data.balance };
      },
    },
    users: {
      async findOne(filter, options) { return { profileSubscription: sessionData(options).profileSubscription }; },
      async updateOne(filter, update, options) {
        const sub = sessionData(options).profileSubscription;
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
