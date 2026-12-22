// Server only. Each novel paragraph is scoped to one episode. A title can be
// changed on the index and episode separately. No player or route keys are exposed.
import { rows, stories } from "./editorial-prose.generated.mjs";

const fields = Object.create(null);
const positions = new Map();
function add(serviceId, id, pages, label, base, max = Math.max(80, base.length * 3)) {
  const key = "editorial." + serviceId + "." + id;
  if (!/^[a-zA-Z0-9_.-]+$/.test(key) || fields[key] || !base.trim()) throw Error("공개 문구 번호 확인 필요 " + key);
  const normalized = base.trim().replace(/\s+/g, " ");
  const targets = pages.filter(page => {
    const token = page + "\n" + normalized;
    const previous = positions.get(token);
    if (previous) {
      if (previous !== key && !fields[previous].label.endsWith(" · 공통")) fields[previous].label += " · 공통";
      return false;
    }
    positions.set(token, key);
    return true;
  });
  if (!targets.length) return;
  fields[key] = { type:"text", literal:true, serviceId, page:targets[0], pages:targets, label, base, max };
}
for (const [service, id, page, label, text] of rows) add(service, id, [page], label, text);
for (const [slug, no, title, beats] of stories) {
  const page = "/stories/" + slug + "/";
  const label = "연이의 운명 노벨 / " + no + " · " + title;
  add("story", slug + ".title", [page, "/stories/"], label + " · 제목", title, 200);
  beats.forEach((text, index) => {
    add("story", slug + ".line." + index, [page], label + " · " + (index + 1) + "문단", text.trim(), 250);
  });
}
positions.clear();
export const editorialFields = Object.freeze(fields);
