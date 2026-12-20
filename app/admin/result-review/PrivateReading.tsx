"use client";

import {useEffect,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
type CustomerReader = typeof import("@/components/fortune/ConsultationReading")["default"];
import {resolveLoveSpeaker} from "../../love-secret-ai/result/love-secret-sections";
import {masterAvatars, productMasters} from "@/components/fortune/master-profiles";
import type {Chapter} from "./review-data";
import cat from "../../yeongnyangi/_components/reading-v5.module.css";
import codex from "@/src/features/master-love-codex/styles/codex.module.css";
import book from "../../life-book-ai/result/LifeBookAiResultClient.module.css";
import fusion from "../../fusion-fortune/fusion-fortune.module.css";

const kinds = {
  "life-book":"lifeBook", "love-secret":"love", "new-year":"newYear", karma:"karma",
  astrology:"astrology", vedic:"vedic", ziwei:"ziwei", "sukuyo-compat":"sukuyo",
} as const;

function portraits(product:string):string[] {
  if (product.startsWith("yn-")) return ["/assets/yeongnyangi/profiles/welcome.webp"];
  if (product==="life-book") return [masterAvatars.yunLifeBook];
  if (product==="codex") return [masterAvatars.master];
  if (product==="fusion") return productMasters.fusion.map(master=>master.avatar);
  if (product==="new-year") return [masterAvatars.neoNewYear];
  if (product==="love-secret") return productMasters.love.map(master=>master.avatar);
  if (product==="karma") return productMasters.karma.map(master=>master.avatar);
  if (product==="astrology" || product==="vedic") return [masterAvatars.yun];
  if (product==="ziwei") return [masterAvatars.musung];
  if (product==="sukuyo-compat") return [masterAvatars.hanbi];
  if (product==="tea") return [masterAvatars.yeoni];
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
  const [loaded,setLoaded] = useState<{source:Chapter[]; count:number}>();
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<ShadowRoot|null>(null);
  const kind = Object.hasOwn(kinds,product) ? kinds[product as keyof typeof kinds] : null;
  const [ConsultationReading,setReading] = useState<CustomerReader | null>();
  useEffect(()=>{
    if (!kind || ConsultationReading!==undefined) return;
    let active=true;
    import("@/components/fortune/ConsultationReading")
      .then(module=>{if (active) setReading(()=>module.default);})
      .catch(()=>{if (active) setReading(null);});
    return ()=>{active=false;};
  },[kind,ConsultationReading]);
  // React renders the same presentational component the customer sees into an inert document.
  // Neither the customer page nor its viewing, tracking and generation hooks are mounted.
  const stage = useMemo(()=>kind && typeof document!=="undefined"
    ? document.implementation.createHTMLDocument("").body : null,[kind]);
  useEffect(() => {
    if (!host.current || (kind && ConsultationReading===undefined)) return;
    root.current ??= host.current.attachShadow({mode:"closed"});
    const doc = document.implementation.createHTMLDocument("검수 본문");
    doc.documentElement.lang = "ko";
    const csp = doc.createElement("meta");
    csp.httpEquiv = "Content-Security-Policy";
    csp.content = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
    // Allow only the approved static images rendered by ConsultationReading and master profiles.
    const avatars = portraits(product).map(path=>new URL(path,location.origin).href);
    const images = new Set(avatars);
    const rendered = stage?.cloneNode(true) as HTMLElement | undefined;
    rendered?.querySelectorAll("img").forEach(img=>{
      const path = img.getAttribute("src") || "";
      if (!/^\/images\/(master-profiles|service-introductions|consultation-rooms)\/[a-z0-9-]+\.webp$/.test(path)) {
        img.remove();
        return;
      }
      img.removeAttribute("srcset");
      img.referrerPolicy="no-referrer";
      img.src=new URL(path,location.origin).href;
      images.add(img.src);
    });
    if (images.size) csp.content += "; img-src " + [...images].join(" ");
    doc.head.append(csp);
    const [rootStyle,articleStyle,headingStyle,textStyle] = readingStyle(product);
    // Only project-owned typography and card rules enter the isolated, script-free document.
    const classes = [rootStyle,articleStyle,headingStyle,textStyle].filter(Boolean);
    rendered?.querySelectorAll("[class]").forEach(el=>el.classList.forEach(name=>{
      if (!classes.includes(name)) classes.push(name);
    }));
    if (classes.length) {
      const styles = doc.createElement("style");
      function readingRules(list:CSSRuleList):string {
        let text = "";
        for (const rule of Array.from(list)) {
          if (rule instanceof CSSMediaRule) {
            const inner = readingRules(rule.cssRules);
            if (inner) text += "@media "+rule.conditionText+"{"+inner+"}";
          } else if (rule instanceof CSSStyleRule && classes.some(name=>rule.selectorText.includes("."+name)) &&
              !/url\s*\(/i.test(rule.cssText)) text += rule.cssText;
        }
        return text;
      }
      for (const sheet of Array.from(document.styleSheets)) {
        if (sheet.href && new URL(sheet.href).origin !== location.origin) continue;
        try {
          styles.append(doc.createTextNode(readingRules(sheet.cssRules)));
        } catch { /* Cross-origin or not yet loaded. The plain reading remains available. */ }
      }
      doc.head.append(styles);
      doc.body.className=rootStyle || "";
    }
    const css = doc.createElement("style");
    css.textContent = "body{font:16px/1.75 system-ui,sans-serif;color:#29251f;background:#fffdf8;max-width:48rem;margin:auto;padding:1rem}article+article{border-top:1px solid #ddd4c4;margin-top:2rem}h2{font-size:1.25rem}p,h2{white-space:pre-wrap;overflow-wrap:anywhere}";
    const theme = getComputedStyle(document.documentElement);
    for (const token of ["--cd-r-card","--cd-r-section","--cd-r-control","--cd-r-sm","--type-reading-measure",
      "--font-reading","--font-premium","--font-body","--type-reading-size","--type-reading-leading"]) {
      const value = theme.getPropertyValue(token);
      if (value && !/url\s*\(/i.test(value)) doc.body.style.setProperty(token,value);
    }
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
      css.textContent += "body{background:#101b2c;color:#f3eee5;--yn-line:#52677e;--gold:#e5c58e;--type-reading-size:17px;--type-reading-leading:1.85;--font-reading:serif;--font-premium:serif}h1{font-size:1.4rem;overflow-wrap:anywhere}img{max-width:100%;height:auto}body>img{object-fit:cover;border-radius:50%;margin-inline-end:6px}";
    }
    doc.head.append(css);
    let readable=0;
    for (const [number,chapter] of chapters.entries()) {
      const article = doc.createElement("article");
      article.className=articleStyle || "";
      const prose = rendered?.children[number]?.firstElementChild;
      const lines = prose ? [chapter.title] : [chapter.title,...chapter.paragraphs];
      for (const [index,line] of lines.entries()) {
        if (!line) continue;
        const el = doc.createElement(index === 0 ? "h2" : "p");
        el.className=(index ? textStyle : headingStyle) || "";
        el.textContent = line;
        article.append(el);
      }
      if (prose) article.append(doc.importNode(prose,true));
      const body=prose ? prose.textContent : Array.from(article.querySelectorAll('p'),p=>p.textContent).join(' ');
      if (/\p{Script=Hangul}{2}/u.test((body || '').replace(/\[(?:문장 )?가림\]/gu,''))) readable++;
      doc.body.append(article);
    }
    const frame = document.createElement("iframe");
    frame.title = "개인정보를 가린 검수 본문";
    frame.setAttribute("sandbox","");
    frame.referrerPolicy = "no-referrer";
    frame.style.cssText = "width:100%;height:65vh;border:1px solid #aaa;border-radius:6px;box-sizing:border-box";
    frame.srcdoc = "<!doctype html>"+doc.documentElement.outerHTML;
    frame.addEventListener("load",()=>{ if (frame.isConnected) setLoaded({source:chapters,count:readable}); },{once:true});
    root.current.replaceChildren(frame);
    return () => frame.remove();
  },[chapters,product,title,stage,kind,ConsultationReading]);
  return <>
    {loaded?.source===chapters && <p role="status" className="text-sm" aria-live="polite">{loaded.count ? '검수 본문 표시 · '+loaded.count+'개 장' : '확인 가능한 본문이 없습니다.'}</p>}
    <div ref={host}/>
    {kind && ConsultationReading===undefined && <p role="status">고객 화면을 준비하고 있습니다.</p>}
    {stage && kind && ConsultationReading && createPortal(chapters.map((chapter,i)=><div key={i}>
      <ConsultationReading kind={kind} index={i} value={chapter.paragraphs.join("\n\n")}
        className={readingStyle(product)[3]}
        speaker={kind==="love" ? resolveLoveSpeaker(chapter.title) : undefined}/>
    </div>),stage)}
  </>;
}
