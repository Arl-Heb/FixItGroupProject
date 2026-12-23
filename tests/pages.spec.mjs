// checks every page gets: no errors, nothing off the side, accessible, headers on
import AxeBuilder from "@axe-core/playwright";
import { PAGES, expect, test } from "./fixit.mjs";

// with animations off, so nothing is measured half faded in
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const [name, path] of Object.entries(PAGES)) {
  test(`${name} page is accessible and fits the screen`, async ({ page }) => {
    // the loading screen moves on by itself, so hold it still
    if (name === "splash") await page.clock.install();
    await page.goto(path);
    if (name === "sent") await expect(page.locator("#reportMessage")).toContainText("could not be loaded");
    if (name === "view") await expect(page.locator("#viewReportMessage")).toContainText("No report was selected");

    const { violations } = await new AxeBuilder({ page }).options({ preload: false }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target).join(", ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test(`${name} page has working links and a skip link`, async ({ page, request }) => {
    if (name === "splash") await page.clock.install();
    await page.goto(path);
    const links = await page.locator("a[href]").evaluateAll(all => all.map(a => a.href));
    for (const link of new Set(links.filter(url => url.startsWith("http://127.0.0.1")).map(url => url.split("#")[0]))) {
      expect((await request.get(link)).status(), link).toBe(200);
    }
    if (name !== "splash") await expect(page.locator('a.skip-link[href="#main"]')).toHaveCount(1);
    if (name !== "splash") await expect(page.locator("main#main")).toHaveCount(1);
  });
}

test("the security headers are on", async ({ request }) => {
  const headers = (await request.get(PAGES.welcome)).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("geolocation=(self)");
});

test("the steps before sending do not load the database code", async ({ page }) => {
  const loaded = [];
  page.on("request", request => { if (request.url().includes("firebasejs")) loaded.push(request.url()); });
  for (const name of ["welcome", "issue", "location", "details", "contact"]) await page.goto(PAGES[name], { waitUntil: "networkidle" });
  expect(loaded).toEqual([]);
});
