"use client";

import {useEffect,useRef} from "react";
import {masterAvatars, productMasters} from "@/components/fortune/master-profiles";
import type {Chapter} from "./review-data";
import cat from "../../yeongnyangi/_components/reading-v5.module.css";
import codex from "@/src/features/master-love-codex/styles/codex.module.css";
import book from "../../life-book-ai/result/LifeBookAiResultClient.module.css";
import fusion from "../../fusion-fortune/fusion-fortune.module.css";

function portraits(product:string):string[] {
  if (product.startsWith("yn-")) return ["/assets/yeongnyangi/profiles/welcome.webp"];
  if (product==="life-book") return [masterAvatars.yunLifeBook];
  if (product==="codex") return [masterAvatars.master];
  if (product==="fusion") return productMasters.fusion.map(master=>master.avatar);
  if (product==="new-year") return [masterAvatars.neoNewYear];
  return [];
}

function readingStyle(product:string) {
  if (product.startsWith("yn-")) return [cat.body,cat.chapter,"",""];
  if (product==="life-book") return [book.readingRoom,book.paperPage,book.chapterTitle,book.chapterProse];
  if (product==="codex") return [codex.root,"",codex.chapterTitle,codex.prose];
  if (product==="fusion") return [fusion.page,"",fusion.readingSectionTitle,fusion.reading];
  return [];
}

// Keep the script-free reading outside the page DOM scanned by analytics.
export default function PrivateReading({chapters,product="",title=""}:{chapters:Chapter[];product?:string;title?:string}) {
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<ShadowRoot|null>(null);
  useEffect(() => {
    if (!host.current) return;
    root.current ??= host.current.attachShadow({mode:"closed"});
    const doc = document.implementation.createHTMLDocument("검수 본문");
    doc.documentElement.lang = "ko";
    const csp = doc.createElement("meta");
    csp.httpEquiv = "Content-Security-Policy";
    csp.content = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
    // The only allowed images are the existing public portraits, never customer-provided URLs.
    const avatars = portraits(product).map(path=>new URL(path,location.origin).href);
    if (avatars.length) csp.content += "; img-src " + avatars.join(" ");
    doc.head.append(csp);
    const [rootStyle,articleStyle,headingStyle,textStyle] = readingStyle(product);
    // Only project-owned typography and card rules enter the isolated, script-free document.
    const classes = [rootStyle,articleStyle,headingStyle,textStyle].filter(Boolean);
    if (classes.length) {
      const styles = doc.createElement("style");
      for (const sheet of Array.from(document.styleSheets)) {
        if (sheet.href && new URL(sheet.href).origin !== location.origin) continue;
        try {
          for (const rule of Array.from(sheet.cssRules)) {
            if (rule instanceof CSSStyleRule && classes.some(name=>rule.selectorText.includes("."+name)) && !/url\s*\(/i.test(rule.cssText)) {
              styles.append(doc.createTextNode(rule.cssText));
            }
          }
        } catch { /* Cross-origin or not yet loaded. The plain reading remains available. */ }
      }
      doc.head.append(styles);
      doc.body.className=rootStyle || "";
    }
    const css = doc.createElement("style");
    css.textContent = "body{font:16px/1.75 system-ui,sans-serif;color:#29251f;background:#fffdf8;max-width:48rem;margin:auto;padding:1rem}article+article{border-top:1px solid #ddd4c4;margin-top:2rem}h2{font-size:1.25rem}p,h2{white-space:pre-wrap;overflow-wrap:anywhere}";
    if (title) {
      const heading = doc.createElement("h1");
      heading.textContent=title;
      for (const avatar of avatars) {
        const image = doc.createElement("img");
        image.src=avatar;
        image.referrerPolicy="no-referrer";
        image.alt="";
        image.width=40;
        image.height=40;
        doc.body.append(image);
      }
      doc.body.append(heading);
      css.textContent += "body{background:#101b2c;color:#f3eee5;--yn-line:#52677e;--gold:#e5c58e;--type-reading-size:17px;--type-reading-leading:1.85;--font-reading:serif;--font-premium:serif}h1{font-size:1.4rem;overflow-wrap:anywhere}img{object-fit:cover;border-radius:50%;margin-inline-end:6px}";
    }
    doc.head.append(css);
    for (const chapter of chapters) {
      const article = doc.createElement("article");
      article.className=articleStyle || "";
      for (const [index,line] of [chapter.title,...chapter.paragraphs].entries()) {
        if (!line) continue;
        const el = doc.createElement(index === 0 ? "h2" : "p");
        el.className=(index ? textStyle : headingStyle) || "";
        el.textContent = line;
        article.append(el);
      }
      doc.body.append(article);
    }
    const frame = document.createElement("iframe");
    frame.title = "개인정보를 가린 검수 본문";
    frame.setAttribute("sandbox","");
    frame.referrerPolicy = "no-referrer";
    frame.style.cssText = "width:100%;height:65vh;border:1px solid #aaa;border-radius:6px;box-sizing:border-box";
    frame.srcdoc = "<!doctype html>"+doc.documentElement.outerHTML;
    root.current.replaceChildren(frame);
    return () => frame.remove();
  },[chapters,product,title]);
  return <div ref={host}/>;
}
