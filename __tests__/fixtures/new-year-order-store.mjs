// All Worker entry points in the order journey share these in-memory collections.
// Preserve BSON dates and ids, and return copies as the native driver does.
import mongoose from 'mongoose';
import sift from 'sift';
import applyProjection from 'mongoose/lib/helpers/projection/applyProjection.js';
import { applyUpdate } from './fake-payment-db.mjs';

const { serialize, deserialize } = mongoose.mongo.BSON;
const copy = row => row == null ? null : deserialize(serialize(row));

function mongoTypes(query) {
  if (Array.isArray(query)) return query.map(mongoTypes);
  if (!query || typeof query !== 'object' || query._bsontype || query instanceof Date || query instanceof RegExp) return query;
  return Object.fromEntries(Object.entries(query).map(([key, value]) => [
    key, key === '$type' && value === 'date' ? Date : mongoTypes(value),
  ]));
}

function project(row, projection) {
  if (!row || !projection || !Object.keys(projection).length) return copy(row);
  const fields = Object.values(projection).includes(1) ? { _id: 1, ...projection } : projection;
  return applyProjection(copy(row), fields);
}

function cursor(rows, options = {}) {
  return {
    sort(spec) {
      rows.sort((a, b) => {
        for (const [key, direction] of Object.entries(spec)) {
          if (a[key] < b[key]) return -direction;
          if (a[key] > b[key]) return direction;
        }
        return 0;
      });
      return this;
    },
    limit(n) { options.limit = n; return this; },
    async toArray() {
      const start = options.skip || 0;
      return rows.slice(start, options.limit ? start + options.limit : undefined).map(row => project(row, options.projection));
    },
  };
}

function collection(name) {
  const rows = [];
  const select = query => rows.filter(sift(mongoTypes(query)));
  function insert(row) {
    const doc = copy({ _id: new mongoose.Types.ObjectId(), ...row });
    if (rows.some(item => String(item._id) === String(doc._id))) throw Object.assign(new Error('Duplicate test id'), { code: 11000 });
    // MonthlyCreditLedger reserves a spend with its unique (userId, type, sourceId) index.
    if (name === 'monthly_credit_ledger' && select({ userId: doc.userId, type: doc.type, sourceId: doc.sourceId }).length) {
      throw Object.assign(new Error('Duplicate monthly credit ledger entry'), { code: 11000 });
    }
    rows.push(doc);
    return doc;
  }
  function update(filter, values, options) {
    const found = select(filter)[0];
    if (found) {
      const before = copy(found);
      applyUpdate(found, { ...values, $setOnInsert: undefined });
      return { before, after: found };
    }
    if (!options?.upsert) return { before: null, after: null };
    const identities = Object.entries(filter).filter(([key, value]) => !key.startsWith('$') && (typeof value !== 'object' || value?._bsontype));
    const inserted = applyUpdate({ ...Object.fromEntries(identities), ...values.$setOnInsert }, values);
    return { before: null, after: insert(inserted) };
  }
  return {
    rows,
    async insertOne(row) { return { insertedId: insert(row)._id }; },
    async findOne(query, options = {}) { return project(select(query)[0], options.projection); },
    find(query, options = {}) { return cursor(select(query), options).sort(options.sort || {}); },
    async countDocuments(query) { return select(query).length; },
    async updateOne(query, values, options) {
      const { before, after } = update(query, values, options);
      return { matchedCount: Number(!!before), modifiedCount: Number(!!before), upsertedCount: Number(!before && !!after) };
    },
    async findOneAndUpdate(query, values, options = {}) {
      const { before, after } = update(query, values, options);
      return project(options.returnDocument === 'after' ? after : before, options.projection);
    },
    aggregate(pipeline) {
      // Only the admin status/amount summary and new-year library listing run here.
      const result = select(pipeline[0].$match);
      if (pipeline[1].$group) {
        const groups = new Map();
        for (const row of result) {
          const group = groups.get(row.status) || { _id: row.status, count: 0, amount: 0 };
          group.count++;
          group.amount += row.paymentAmount;
          groups.set(row.status, group);
        }
        return cursor([...groups.values()]);
      }
      if (pipeline.length !== 4 || !pipeline[1].$sort || !pipeline[2].$limit || !pipeline[3].$project) throw new Error('Unexpected library pipeline');
      // The synthetic report has a top-level topic and no summary excerpt.
      const fields = Object.fromEntries(Object.entries(pipeline[3].$project).filter(([, value]) => value === 1));
      return cursor(result, { projection: fields }).sort(pipeline[1].$sort).limit(pipeline[2].$limit);
    },
  };
}

export function newYearOrderStore() {
  const collections = new Map();
  return {
    clear() { collections.clear(); },
    collection(name) {
      if (!collections.has(name)) collections.set(name, collection(name));
      return collections.get(name);
    },
  };
}
