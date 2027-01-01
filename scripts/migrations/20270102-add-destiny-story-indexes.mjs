/**
 * 운명 서사 이야기 진행(destinyStorySessions) 인덱스. 자동으로 돌지 않는다. --check 는 읽기만 한다.
 * 스키마는 autoIndex:false 라 이 파일을 돌려야 인덱스가 생긴다. sessionId unique 가 없으면 같은 이야기가 둘로 갈릴 수 있다.
 * 이 컬렉션에는 삭제 기한(TTL)을 두지 않는다 — 이용자가 읽은 이야기는 기간이 지나도 지우지 않는다.
 *
 * 사용: node scripts/migrations/20270102-add-destiny-story-indexes.mjs [--check]
 */
import { config } from "dotenv";
import { connectDb, mongoose } from "../../worker/lib/db.js";
import { DestinyStorySession } from "../../worker/lib/models.js";

config({ path: ".env.local" }); config({ path: ".env" });
const check = process.argv.includes("--check");
const env = { MONGO_URI: process.env.MONGO_URI || process.env.MONGODB_URI || "", MONGODB_URI: process.env.MONGODB_URI || process.env.MONGO_URI || "" };
if (!env.MONGO_URI) { console.error("MONGO_URI or MONGODB_URI is required."); process.exit(1); }

const specs = [
  [DestinyStorySession, { sessionId: 1 }, { unique: true, name: "destiny_story_session_unique" }],
  [DestinyStorySession, { userId: 1, updatedAt: -1 }, { name: "destiny_story_user_updated" }],
];

await connectDb(env);
let missing = 0;
for (const [model, key, options] of specs) {
  const label = `${model.collection.collectionName} ${options.name}`;
  const existing = await model.collection.indexes().catch(() => []);
  const exists = existing.some((item) => JSON.stringify(item.key) === JSON.stringify(key));
  if (check) {
    console.log(`${exists ? "OK" : "MISSING"} ${label}`);
    if (!exists) missing += 1;
    continue;
  }
  if (exists) { console.log(`SKIP ${label} (already present)`); continue; }
  try {
    await model.collection.createIndex(key, options);
    console.log(`CREATED ${label}`);
  } catch (error) {
    console.error(`FAILED ${label}: ${error?.codeName || error?.code || ""} ${error?.message || error}`);
    process.exitCode = 1;
  }
}
await mongoose.disconnect();
if (check && missing) process.exitCode = 1;
