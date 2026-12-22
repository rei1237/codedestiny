import { documentHtml, fitBriefingPages } from "@/lib/neo-consultation/briefing.mjs";

const width = 190;
const height = 272;
const maxBytes = 20 * 1024 * 1024;

async function portrait() {
  const response = await fetch("/images/master-profiles/neo-strategy-portrait.webp", {
    mode: "same-origin", redirect: "error", credentials: "omit",
  });
  if (!response.ok) throw Error("CHECK_PORTRAIT");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let data = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    data += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(data);
}

// Isolate the report from the admin layout. Only the application portrait and
// its bundled Korean fallback font can be requested. No draft data leaves here.
export async function browserPdf(packet: unknown, draft: unknown): Promise<Uint8Array> {
  const [{ default: capture }, { jsPDF }, image] = await Promise.all([
    import("html2canvas"), import("jspdf"), portrait(),
  ]);
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox","allow-same-origin");
  frame.setAttribute("aria-hidden","true");
  frame.tabIndex = -1;
  frame.referrerPolicy = "no-referrer";
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:780px;height:1100px;border:0;pointer-events:none";
  try {
    const html = documentHtml(packet, draft, image, { browser:true });
    const loaded = new Promise<void>((resolve,reject) => {
      frame.onload = () => resolve();
      frame.onerror = () => reject(Error("CHECK_PDF_FRAME"));
    });
    frame.srcdoc = html;
    document.body.append(frame);
    await loaded;
    const doc = frame.contentDocument;
    if (!doc) throw Error("CHECK_PDF_FRAME");
    await doc.images[0].decode();
    if (!(await fitBriefingPages(doc))) throw Error("CHECK_PAGE_FIT");
    const pages = [...doc.querySelectorAll("article")];
    const pdf = new jsPDF({ unit: "mm", format: [width,height], compress:true });
    pdf.setProperties({ title:"네오의 전략 편지" });
    for (let i=1; i<pages.length; i++) pdf.addPage([width,height]);
    // Reserve room for PDF object streams, annotations and page metadata.
    let budget = maxBytes - 512 * 1024;
    for (const [index, page] of pages.entries()) {
      const allowance = budget / (pages.length - index);
      pdf.setPage(index+1);
      const canvas = await capture(page, {
        scale: Math.max(1.2, Math.min(2, 2 * Math.sqrt(allowance / 385000))),
        logging:false, backgroundColor:null,
        ignoreElements: el => el.tagName === "ARTICLE" && el.id !== page.id,
      });
      if (!canvas.width || !canvas.height) throw Error("CHECK_PDF_PAGE");
      let jpg = canvas.toDataURL("image/jpeg",0.82);
      for (const quality of [0.75, 0.66, 0.58]) {
        if (jpg.length * 0.75 <= allowance) break;
        jpg = canvas.toDataURL("image/jpeg",quality);
      }
      budget -= jpg.length * 0.75;
      if (budget < 0) throw Error("CHECK_PDF_SIZE");
      pdf.addImage(jpg,"JPEG",0,0,width,height);
      canvas.width = canvas.height = 0;
      const box = page.getBoundingClientRect();
      const x = width/box.width, y = height/box.height;
      for (const a of page.querySelectorAll("a")) {
        const pageNumber = Number(a.getAttribute("href")?.slice(2));
        if (!Number.isInteger(pageNumber) || pageNumber<1 || pageNumber>pages.length) throw Error("CHECK_PDF_LINK");
        const rect = a.getBoundingClientRect();
        pdf.link((rect.left-box.left)*x, (rect.top-box.top)*y, rect.width*x, rect.height*y, { pageNumber });
      }
    }
    const result = new Uint8Array(pdf.output("arraybuffer"));
    if (result.length > maxBytes) throw Error("CHECK_PDF_SIZE");
    return result;
  } finally {
    frame.remove();
  }
}
