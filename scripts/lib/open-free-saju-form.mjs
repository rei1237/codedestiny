/** Open the visible free reading from the homepage on both mobile and desktop. */
export async function openFreeSajuForm(page, origin) {
  if (origin) await page.goto(origin + '/ggulggul/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.cdOneStepFreeSajuEntry === 'function');
  const homeLink = page.locator('.yh-hero-cta[data-action="cdOneStepFreeSajuEntry"]:visible').first();
  if (await homeLink.count()) {
    await homeLink.click();
    return;
  }
  // FLOW_V2(2026-12-19) 뒤 하단 '마이' 탭이 사라졌다. 같은 계정 시트를 헤더 계정 버튼으로 연다.
  // 보이는 계정 진입 버튼이 있으면 누르고, 없으면(모바일 비로그인 등) 셸의 같은 열기 함수로 연다.
  const opener = page.locator('[data-cd-sheet-open="cdAccountSheet"]:visible').first();
  if (await opener.count()) await opener.click();
  else await page.evaluate(() => window.cdOpenAccount());
  const mySheet = page.getByRole('dialog', { name: '마이' });
  await mySheet.getByText('기본 운세와 이용 안내', { exact: true }).click();
  await mySheet.getByRole('link', { name: '무료로 내 만세력 보기', exact: true }).click();
}
