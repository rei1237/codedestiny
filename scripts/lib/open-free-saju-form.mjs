/** Open the visible free reading from the homepage on both mobile and desktop. */
export async function openFreeSajuForm(page, origin) {
  if (origin) await page.goto(origin + '/ggulggul/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.cdOneStepFreeSajuEntry === 'function');
  await page.locator('.yh-hero-cta[data-action="cdOneStepFreeSajuEntry"]').click();
}
