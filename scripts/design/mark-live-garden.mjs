import { JSDOM } from "jsdom";
import { livePages } from "../../lib/cms/live-pages.mjs";

// Insert markers in the original source instead of serializing parsed HTML.
// The shell contains templates and inline controllers whose bytes must stay intact.
export function markLiveGarden(html) {
  const dom = new JSDOM(html, { includeNodeLocations: true });
  const doc = dom.window.document;
  const keys = livePages["/ggulggul/"];
  const allowed = Object.fromEntries(Object.entries(keys).map(([type, rows]) =>
    [type, new Set(rows.map(([key]) => key))]));
  const insertions = new Map();
  function mark(node, type, key) {
    if (!node || !allowed[type]?.has(key)) return;
    if (type === "text" && (node.childElementCount || node.hasAttribute("data-cd-vars") || node.hasAttribute("data-cd-play-price"))) return;
    const attr = "data-cd-" + (type === "text" ? "copy" : type);
    if (node.hasAttribute(attr)) return;
    const start = dom.nodeLocation(node)?.startTag;
    if (!start) return;
    const pos = start.endOffset - (html[start.endOffset - 2] === "/" ? 2 : 1);
    insertions.set(pos, ` ${attr}="${key}"`);
  }
  for (const node of doc.querySelectorAll("[data-cd-trans]")) {
    mark(node, "text", "garden." + node.getAttribute("data-cd-trans"));
  }
  mark(doc.querySelector("[data-home-hero] .yh-garden-picture img"), "image", "garden.hero.image");
  for (const card of doc.querySelectorAll("[data-picker-featured]")) {
    const id = card.querySelector("[data-picker-service-id]")?.getAttribute("data-picker-service-id");
    mark(card, "card", "garden.featured." + id);
    mark(card.querySelector(".gk-card__media img"), "image", `garden.featured.${id}.image`);
  }
  for (const item of doc.querySelectorAll("[data-cd-free-promo-item]")) {
    const id = item.getAttribute("data-cd-free-promo-item");
    if (item.parentElement?.id === "cdQuickServices") {
      mark(item, "card", "garden.quick." + id);
      mark(item.querySelector("img"), "image", `garden.quick.${id}.image`);
    } else if (item.matches(".cdh-promo__chips > li > *")) {
      mark(item.parentElement, "card", "garden.chip." + id);
    }
  }
  for (const slide of doc.querySelectorAll("[data-signature-letter-slide][data-cd-service]")) {
    const id = slide.getAttribute("data-cd-service");
    mark(slide.querySelector(".cd-consult-letter__portrait img"), "image", `garden.letter.${id}.image`);
    mark(slide.querySelector(".cd-consult-letter__description"), "text", `garden.letter.${id}.description`);
  }
  dom.window.close();
  let out = "", last = 0;
  for (const [pos, marker] of [...insertions].sort(([a],[b]) => a-b)) {
    out += html.slice(last, pos) + marker;
    last = pos;
  }
  return out + html.slice(last);
}
