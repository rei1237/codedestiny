/**
 * 운명 서사 이야기 진행(destinyStorySessions) 인덱스. 자동으로 돌지 않는다. --check 는 읽기만 한다.
 * 스키마는 autoIndex:false 라 이 파일을 돌려야 인덱스가 생긴다. sessionId unique 가 없으면 같은 이야기가 둘로 갈릴 수 있다.
 * 이 컬렉션에는 삭제 기한(TTL)을 두지 않는다 — 이용자가 읽은 이야기는 기간이 지나도 지우지 않는다.
 *
 * 사용: node scripts/migrations/20270102-add-destiny-story-indexes.mjs --db=<DB 이름> [--apply]
 *   기본은 읽기만 한다(--check 와 같다). 만들 때는 --apply 를 붙인다.
 *   스테이징과 운영은 같은 클러스터에서 DB 이름만 다르다. 그래서 대상 DB 를 --db 로 반드시 적게 하고,
 *   연결된 DB 이름이 그와 다르면 아무것도 하지 않고 끝낸다(이름을 빼먹어 운영에 쓰는 사고를 막는다).
 */
import { config } from "dotenv";
import { connectDb, mongoose } from "../../worker/lib/db.js";
import { DestinyStorySession } from "../../worker/lib/models.js";

config({ path: ".env.local" }); config({ path: ".env" });
const check = !process.argv.includes("--apply");
const target = (process.argv.find((arg) => arg.startsWith("--db=")) || "").slice(5).trim();
if (!target) { console.error("--db=<database name> is required (for example --db=code_destiny_staging)."); process.exit(1); }
const env = { MONGO_URI: process.env.MONGO_URI || process.env.MONGODB_URI || "", MONGODB_URI: process.env.MONGODB_URI || process.env.MONGO_URI || "", MONGO_DB_NAME: target };
if (!env.MONGO_URI) { console.error("MONGO_URI or MONGODB_URI is required."); process.exit(1); }
// connectDb 가 process.env 의 DB 이름을 먼저 볼 수 있어 함께 맞춘다.
process.env.MONGO_DB_NAME = target;

const specs = [
  [DestinyStorySession, { sessionId: 1 }, { unique: true, name: "destiny_story_session_unique" }],
  [DestinyStorySession, { userId: 1, updatedAt: -1 }, { name: "destiny_story_user_updated" }],
];

await connectDb(env);
const connected = mongoose.connection.db?.databaseName || "";
console.log(`TARGET db=${connected} mode=${check ? "check" : "apply"}`);
if (connected !== target) {
  console.error(`Connected database "${connected}" is not the requested "${target}". Nothing was changed.`);
  await mongoose.disconnect();
  process.exit(1);
}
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
