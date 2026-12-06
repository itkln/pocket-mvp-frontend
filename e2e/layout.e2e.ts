import type { Page } from "@playwright/test";
import { DISH, expect, test, VENDOR } from "./support";

// On a narrow screen nothing may push the page sideways. A wide table in its own scroller is fine.
const sizes = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];
const locales = ["ru", "en", "ua", "sk"];

async function measure(page: Page, url: string, wide: string[]) {
  await page.goto(url);
  await page.locator("h1, h2").filter({ visible: true }).first().waitFor();
  // The heading comes before the data; the live screens never go idle on the network.
  await page.waitForTimeout(800);
  for (const size of sizes) {
    await page.setViewportSize(size);
    await page.waitForTimeout(150);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    if (extra > 1) wide.push(`${new URL(url).pathname} at ${size.width}: +${extra}px`);
  }
}

for (const locale of locales)
  test(`no sideways scrolling: ${locale}`, async ({ venue, openPage }) => {
    test.setTimeout(180_000);
    const token = await venue.tableToken("01");
    const wide: string[] = [];
    const guest = await openPage();
    for (const path of [
      `qr/${token}`,
      `qr/${token}/menu`,
      `qr/${token}/bill`,
      `r/${venue.id}`,
      `r/${venue.id}/reservation`,
      "login",
      "register",
    ])
      await measure(guest, `${DISH}/${locale}/${path}`, wide);
    const owner = await openPage({}, venue.ownerContext);
    for (const path of [
      "overview",
      "orders",
      "bookings",
      "menu",
      "floor",
      "team",
      "payments",
      "analytics",
      "reviews",
      "venue",
      "account",
    ])
      await measure(owner, `${VENDOR}/${locale}/owner/${path}`, wide);
    for (const path of ["welcome", "privacy"])
      await measure(guest, `${VENDOR}/${locale}/${path}`, wide);
    expect(wide).toEqual([]);
  });
