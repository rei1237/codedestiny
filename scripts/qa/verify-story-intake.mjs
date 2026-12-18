// Offline browser regression for shared intake components. All URLs are fulfilled in memory.
import '../lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const mocks = {
  'next/navigation': 'export const notFound = () => { throw Error("Unknown catalogue entry"); };',
  'next/image': 'export default () => null;',
  '@/styles/fonts-serif.css': '',
  'next/link': 'import { createElement } from "react"; export default props => createElement("a", props);',
  '@/app/components/PriceBadge': 'export const PriceBadge = () => "테스트 금액";',
  '@/app/components/ReviewProof': 'export default () => null;',
  '@/app/components/ProductMasterStrip': 'export default () => null;',
  '@/lib/seo/siteSeo': 'export const toCanonicalUrl = href => href;',
  '@/lib/seo/page-open-graph': 'export const pageOpenGraph = () => ({});',
  '@/app/components/SavedBirthProfilePicker': 'export default () => null;',
  '@/app/hooks/useAiProfileSeed': 'export const useAiProfileSeed = () => ({});',
  '@/app/components/expert-consulting/ConsultationScene': 'export default () => null;',
  '@/components/fortune/MasterProfile': 'export default () => null;',
  '@/app/_lib/auth-client': 'export const authFetch = () => {throw Error("Unexpected auth request")};',
  '@/lib/i18n/useT': 'export const useLocale = () => "ko";',
  '@/constants/loadingMessages': 'export const getCurrentLoadingLocale = () => "ko";',
  './TeaHouseAlbumInvitation': 'export default () => null;',
  '../lib/teaHouseCopy': 'export const useTeaHouseCopy = (_,fallback) => fallback;',
  '../data/consultPricing': 'export const getFortuneTeaHouseConsultPriceLabel = () => "테스트 금액";',
  './CodexReveal': 'export default ({children}) => children;',
  './CodexConsultationForm': 'export default () => null;',
  '@/app/_lib/billing-client': 'export const isIosAppRuntime = () => false, isMobileAppRuntime = () => false;',
  '@/app/hooks/useServerPrice': 'export function useServerPrice(){return {label:"테스트 금액",loading:false,source:"registry",amountKRW:1}}',
  '@/lib/payment/consultation-price-facts': 'export const consultationPriceFacts = () => ({ passTier: "테스트" });',
  '@/worker/lib/paid-feature-registry.js': 'export const getPaidFeaturePaymentPolicy = () => ({ allowedPaymentMethods:["PASS","DIRECT_KRW"] });',
};
const source = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { birthSummary, PurchaseSummary } from "@/app/components/purchase-flow/PurchaseFacts";
import { focusStoryStart } from "@/app/consultations/story-start";
import { ExistingOrder } from "@/app/components/purchase-flow/ExistingOrder";
import { InputLogin, useRestoreInput } from "@/app/components/purchase-flow/InputLogin";
import BirthTimeInput from "@/app/components/BirthTimeInput";
import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import ConsultationStory from "@/app/consultations/[slug]/page";
import FateWarningEpisode from "@/app/heukwol/FateWarningEpisode";
import FortuneTeaHouseLanding from "@/src/features/fortune-tea-house/components/FortuneTeaHouseLanding";
import CodexBirthGate, { EMPTY_CODEX_BIRTH } from "@/src/features/master-love-codex/components/CodexBirthGate";

function Intake() {
  const [form, setForm] = useState({birthDate:"", birthTime:"", name:"다온",calendarType:"lunar",isLeapMonth:true});
  const [done, setDone] = useState(false);
  useRestoreInput(true, "fixture", "#ziwei-consultation-form", form, setForm);
  if (location.search) return <ExistingOrder completed={done} resultId="result" needsAttention={!done} onRefresh={()=>setDone(true)} />;
  return <section id="ziwei-consultation-form" ref={focusStoryStart}>
    <label>생년월일<input {...birthDateTextInputProps(form.birthDate, birthDate => setForm({...form,birthDate}))} /></label>
    <label>출생 시간<BirthTimeInput value={form.birthTime} onChange={e=>setForm({...form,birthTime:e.target.value})}/></label>
    <PurchaseSummary compact service="자미두수 상담" featureKey="fixture" readers={["무성"]}
      receives={["열두 궁에 나타난 성향과 일·재물·인연의 흐름"]}
      before={[{label:"상담 대상",value: birthSummary(form)}]} />
    <InputLogin featureKey="fixture" value={form} />
  </section>;
}
function TeaChoice() {
  const [mode, select] = useState("");
  return mode ? <p data-tea-input={mode}>질문 입력</p>
    : <FortuneTeaHouseLanding hasSeenPrologue={false} onEnter={select}/>;
}
const root = createRoot(document.getElementById("root"));
const path = location.pathname;
if (path.startsWith("/consultations/")) {
  ConsultationStory({params:Promise.resolve({slug:path.split("/")[2]})}).then(view => root.render(view));
} else if (path === "/heukwol/") {
  root.render(<><FateWarningEpisode priceLabel="테스트 금액"/><section id="heukwol-profile" tabIndex={-1}>출생 정보</section></>);
} else if (path === "/fortune-tea-house/") root.render(<TeaChoice/>);
else if (path === "/master-love-codex/") root.render(<CodexBirthGate value={EMPTY_CODEX_BIRTH} busy={false} awaitingOrder/>);
else if (path === "/neo-operation-room/") root.render(<form ref={focusStoryStart} id="neo-operation-command-deck">상담 선택</form>);
else root.render(<Intake/>);
`;
const js = await build({
  stdin: { contents: source, resolveDir: process.cwd(), loader: 'tsx' },
  plugins: [{ name: 'fixtures', setup(b) {
    b.onResolve({ filter: /.*/ }, ({ path }) => Object.hasOwn(mocks, path) ? { path, namespace: 'fixtures' } : undefined);
    b.onLoad({ filter: /.*/, namespace: 'fixtures' }, ({ path }) => ({ contents: mocks[path], resolveDir: process.cwd() }));
  }}],
  outdir: 'out', write: false, bundle: true, jsx: 'automatic', loader: { '.module.css': 'local-css' },
  external: ['/images/*', '/fonts/*', '/assets/*'],
  define: { 'process.env.NODE_ENV': '"production"' },
});
const asset = ext => js.outputFiles.find(file => file.path.endsWith(ext)).text;
const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>body{margin:0;font-family:sans-serif;background:#121832;color:#f5f1fa}
main{max-width:540px;padding:16px;margin:0 auto}label{display:grid;gap:6px;margin-bottom:16px}
input{box-sizing:border-box;min-height:44px;width:100%;font:inherit}a{display:inline-flex;align-items:center;min-height:44px;color:inherit}
${asset('.css')}</style><div style="height:105vh"></div><main id="root"></main><div style="height:50vh"></div>
<script src="/bundle.js"></script></html>`;
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => { console.error(error.message); errors.push(error.message); });
  const origin = 'http://127.0.0.1';
  await page.route('**/*', route => {
    const { pathname, origin: host } = new URL(route.request().url());
    if (host !== origin || route.request().method() !== 'GET') return route.abort();
    if (pathname === '/bundle.js') return route.fulfill({body:asset('.js'),contentType:'application/javascript'});
    if (!route.request().isNavigationRequest()) return route.fulfill({status:204});
    return route.fulfill({body:pathname === '/login/' ? '<main>Mock login</main>' : html,contentType:'text/html'});
  });
  for (const width of [320, 360, 390, 430, 1280]) {
    await page.setViewportSize({width, height:850});
    await page.goto(origin + '/ziwei-ai/#ziwei-consultation-form');
    await page.waitForSelector('#ziwei-consultation-form:focus');
    await page.keyboard.press('Tab');
    await page.keyboard.type('19900618');
    await page.keyboard.press('Tab');
    await page.keyboard.type('0820');
    await page.keyboard.press('Tab');
    const summary = page.locator('[data-purchase-summary]');
    await summary.getByText(/다온 · 1990-06-18 · 음력 윤달 · 08:20/).waitFor();
    await summary.getByText('이용권 · 단건 결제', {exact:true}).waitFor();
    assert.doesNotMatch(await summary.innerText(), /월정석/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth), width);
    if (process.env.STORY_QA_PREVIEW === String(width)) console.log('PREVIEW ' + (await summary.screenshot()).toString('base64'));
    await page.getByRole('link',{name:'로그인하고 작성 이어가기'}).click();
    await page.waitForURL('**/login/**');
    const next = new URL(page.url()).searchParams.get('next');
    assert.equal(next,'/ziwei-ai/');
    await page.goto(origin + next);
    await summary.getByText(/1990-06-18 · 음력 윤달 · 08:20/).waitFor();
    assert.equal(await page.evaluate(()=>sessionStorage.length), 0);
    await page.goto(origin + '/ziwei-ai/?cid=mock');
    await page.getByRole('button',{name:'기존 주문 다시 확인하기'}).click();
    await page.getByRole('link',{name:'결과 읽기'}).waitFor();
    assert.equal(await summary.count(),0);
    assert.equal(await page.getByRole('button').count(),0);
    console.log('PASS',width);
  }
  await page.setViewportSize({width:390, height:844});
  for (const [slug, target] of [
    ['tea', '/fortune-tea-house/#tea-methods'], ['codex', '/master-love-codex/#codex-birth'],
    ['neo', '/neo-operation-room/#neo-operation-command-deck'], ['heukwol', '/heukwol/#heukwol-profile'],
  ]) {
    await page.goto(origin + (slug === 'heukwol' ? '/heukwol/' : '/consultations/' + slug + '/'));
    const href = slug === 'heukwol' ? '#heukwol-profile' : target;
    const anchor = page.locator('[data-episode="' + slug + '"] a[href="' + href + '"]');
    await anchor.click();
    await page.waitForURL(origin + target);
    await page.waitForSelector('#' + target.split('#')[1] + ':focus');
    if (slug === 'tea') {
      await page.locator('#tea-methods article button').first().click();
      await page.waitForSelector('[data-tea-input]');
    }
    if (slug === 'codex') {
      await page.locator('#codex-birth input[inputmode="numeric"]').first().waitFor();
      assert.equal(await page.getByText('기존 주문을 확인하고 있어요.').count(),1);
    }
    console.log('PASS',slug,'CTA');
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
