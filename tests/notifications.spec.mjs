// updates that arrive while a page is open. On its own because the smaller browser the
// other tests use cannot show notifications
import { becomeStaff, change, expect, openAsStaff, sendReport, test } from "./fixit.mjs";

test.use({ channel: "chromium" });

test("an open page updates by itself, and sends a notification if it is in the background", async ({ page, other, context, baseURL }) => {
  await context.grantPermissions(["notifications"], { origin: baseURL });
  const reference = await sendReport(page);
  await page.clock.install();
  await page.getByRole("link", { name: "My reports" }).click();
  await page.getByRole("link", { name: /^View / }).click();
  await expect(page.locator("#reportStatus")).toHaveText("Received");

  await becomeStaff(other);
  await change(await openAsStaff(other, reference), { progress: "In progress" });
  await expect(other.locator(".staff-report")).toContainText("Saved.");

  await page.evaluate(() => Object.defineProperty(document, "hidden", { value: true, configurable: true }));
  await page.clock.runFor(61000);
  await expect(page.locator("#reportStatus")).toHaveText("In progress");
  await expect(page.locator(".news")).toContainText("now in progress");
  await expect.poll(() => page.evaluate(async () => {
    const worker = await navigator.serviceWorker.getRegistration();
    return worker ? (await worker.getNotifications()).map(notification => notification.body) : [];
  })).toEqual(["Pothole or road damage: your report is now in progress"]);
});

