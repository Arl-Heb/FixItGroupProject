// what happens after sending: updates, the map of reports and the Council staff page
import AxeBuilder from "@axe-core/playwright";
import {
  PAGES, becomeStaff, button, change, createAccount, expect, newEmail, newSpot, openAsStaff, openMenu, picture, sendReport, test
} from "./fixit.mjs";

const accessible = async page => {
  const { violations } = await new AxeBuilder({ page }).options({ preload: false }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
};

test("staff can give a report to a team and reply, and the person sees it", async ({ page, other, map }) => {
  const spot = newSpot();
  map.search = async () => [spot];
  await page.goto(PAGES.welcome);
  const reference = await sendReport(page, { photo: await picture(page, 300, 200), contact: { name: "Jane", email: "jane@example.com" } });

  await becomeStaff(other);
  const row = await openAsStaff(other, reference);
  await expect(row).toContainText("Big hole by the crossing");
  await expect(row).toContainText("Jane · jane@example.com");
  await expect(row.getByAltText(`Photo sent with report ${reference}`)).toBeVisible();
  await row.getByLabel("Team").selectOption("Roads and footpaths");
  await expect(row.getByLabel("Progress")).toHaveValue("In progress");
  await change(row, { message: "A crew is coming on Friday." });
  await expect(row).toContainText("The person who sent it will see this.");
  await accessible(other);

  // the next page they open tells them, once
  await page.goto(PAGES.welcome);
  await expect(page.locator(".news")).toContainText("Pothole or road damage: your report is now in progress");
  await page.getByRole("link", { name: "My reports" }).or(page.locator(".news a")).first().click();
  await expect(page.locator("#reportStatus")).toHaveText("In progress");
  await expect(page.locator("#reportReply")).toHaveText("A crew is coming on Friday.");
  await expect(page.locator('#reportTracker [aria-current="step"]')).toContainText("with Roads and footpaths");
  await expect(page.locator("#reportHistory li")).toHaveCount(2);
  await accessible(page);
  await page.goto(PAGES.map);
  await page.waitForTimeout(800);
  await expect(page.locator(".news")).toHaveCount(0);
});

test("an update is badged until the report is opened", async ({ page, other }) => {
  const reference = await sendReport(page);
  await becomeStaff(other);
  await change(await openAsStaff(other, reference), { progress: "Fixed" });
  await expect(other.locator(".staff-report")).toContainText("Saved.");

  await page.goto(PAGES.reports);
  await expect(page.locator(".report-card")).toContainText("Updated");
  await expect(page.locator(".report-card")).toContainText("This has been fixed.");
  await page.getByRole("button", { name: "Menu, 1 new" }).click();
  await expect(page.locator(".menu__count")).toHaveText("1 new");
  await accessible(page);
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: /^View / }).click();
  await expect(page.locator("#reportTracker")).toContainText("Not needed");
  await page.goto(PAGES.reports);
  await expect(page.locator(".report-card")).toHaveCount(1);
  await expect(page.locator(".report-card")).not.toContainText("Updated");
});

test("closing a report needs a reason, and it can be opened again", async ({ page, other }) => {
  const reference = await sendReport(page);
  await becomeStaff(other);
  const row = await openAsStaff(other, reference);
  await change(row, {});
  await expect(row).toContainText("Nothing has been changed.");
  await change(row, { progress: "Closed" });
  await expect(row).toContainText("Write a message saying why");
  await change(row, { message: "This is on private land." });
  await expect(row).toContainText("Saved.");
  await change(row, { progress: "Received" });
  await expect(row.locator(".staff-history")).toContainText("Reopened");
});

test("two staff changing the same report do not undo each other", async ({ page, other }) => {
  const reference = await sendReport(page);
  await becomeStaff(other);
  const row = await openAsStaff(other, reference);
  await other.evaluate(async number => {
    const { getAllReports, updateReport } = await import("/js/staff.js");
    const report = (await getAllReports()).find(item => item.referenceNumber === number);
    await updateReport(report, { status: "Fixed", team: "", message: "Done" });
  }, reference);
  await change(row, { progress: "In progress" });
  await expect(row).toContainText("Someone else has just changed this report");
});

test("a report copied into an account shows once to staff, and both copies change", async ({ page, other }) => {
  const reference = await sendReport(page);
  const email = newEmail();
  await createAccount(other, email);
  await page.goto(PAGES.login);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("correct-horse");
  await button(page, "Log in").click();
  await page.waitForURL(/my-reports/);

  await openMenu(other);
  await button(other, "Log out").click();
  await other.waitForURL(/Arleia%20Page%201/);
  await becomeStaff(other);
  await change(await openAsStaff(other, reference), { progress: "Fixed" });
  await expect(other.locator(".staff-report")).toContainText("Saved.");
  await page.reload();
  await expect(page.locator(".report-card .status")).toHaveText("Fixed");
});

test("the staff page is closed to everyone else", async ({ page }) => {
  await page.goto(PAGES.council);
  await expect(page.locator("#staffLogIn")).toBeVisible();
  await sendReport(page);
  await page.goto(PAGES.council);
  await expect(page.locator("#staffLogIn")).toBeVisible();
  await createAccount(page, newEmail());
  await page.goto(PAGES.council);
  await expect(page.locator("#staffMessageText")).toContainText("not on the staff list");
  await expect(page.locator("#staff")).toBeHidden();
  const code = await page.evaluate(async () => {
    const { getAllReports } = await import("/js/staff.js");
    return getAllReports().then(() => "let in", error => error.code);
  });
  expect(code).toBe("permission-denied");
});

test("a report shows on the map without anything the person typed", async ({ page, other, map }) => {
  const spot = newSpot();
  map.search = async () => [spot];
  await sendReport(page, { issue: "Other community issue", kind: "Fallen tree", description: "Secret words", contact: { name: "Jane Private", email: "jane@example.com" } });
  const saved = await other.goto(PAGES.map).then(() => other.evaluate(async ({ lat }) => {
    const { getPublicReports } = await import("/js/public-reports.js");
    return (await getPublicReports()).find(report => report.latitude === Number(lat));
  }, spot));
  expect(Object.keys(saved).sort()).toEqual(["createdAt", "id", "issueType", "latitude", "longitude", "status", "votes"]);
  expect(saved.issueType).toBe("Fallen tree");

  await other.locator("#issueFilter").selectOption("Fallen tree");
  await expect(other.locator(".map-report").first()).toContainText("Fallen tree");
  await expect(other.locator(".report-pin").first()).toBeAttached();
  await other.locator(".map-report__show").first().click();
  await expect(other.locator(".report-popup")).toContainText("Queen Street");
  await accessible(other);
  await other.locator("#statusFilter").selectOption("Fixed");
  await expect(other.locator(".map-report__status--received")).toHaveCount(0);
});

test("something typed in for the problem never goes on the map", async ({ page, map }) => {
  const spot = newSpot();
  map.search = async () => [spot];
  await page.goto(PAGES.issue);
  await page.getByText("Other community issue").click();
  await page.getByText("Something else").click();
  await page.locator("#otherDetail").fill("My neighbour Bob");
  await button(page, "Continue").click();
  await page.locator("#addressInput").fill("Somewhere");
  await button(page, "Continue").click();
  await page.locator("#reportDescription").fill("Words");
  await button(page, "Continue").click();
  await button(page, "Continue").click();
  await page.waitForURL(/report-check/);
  await page.getByText("I confirm these details are correct").click();
  await button(page, "Send report").click();
  await page.waitForURL(/report-sent/);
  await page.goto(PAGES.map);
  const issue = await page.evaluate(async ({ lat }) => {
    const { getPublicReports } = await import("/js/public-reports.js");
    return (await getPublicReports()).find(report => report.latitude === Number(lat)).issueType;
  }, spot);
  expect(issue).toBe("Other community issue");
});

test("the location step points out the same problem, and Me too counts once each", async ({ page, other, map }) => {
  const spot = newSpot();
  map.search = async () => [spot];
  const reference = await sendReport(page);

  await other.goto(PAGES.location);
  await other.locator("#addressInput").fill("Somewhere");
  await other.keyboard.press("Enter");
  await expect(other.locator("#nearby")).toContainText("Pothole or road damage, about 5 m away. Received.");
  const vote = other.locator("#nearby .me-too");
  await vote.click();
  await expect(vote).toHaveText("Me too · 1");
  await expect(vote).toHaveAttribute("aria-pressed", "true");
  await accessible(other);
  await vote.click();
  await expect(vote).toHaveText("Me too");
  await vote.click();
  await expect(vote).toHaveText("Me too · 1");

  // the button forgets when the browser is cleared, but the database does not
  await other.evaluate(() => localStorage.removeItem("fixit-votes"));
  await other.reload();
  await other.keyboard.press("Tab");
  await expect(vote).toHaveText("Me too · 1");
  await vote.click();
  await expect(vote).toHaveAttribute("aria-pressed", "true");
  await expect(vote).toHaveText("Me too · 1");

  // a fixed one is not worth pointing out
  await becomeStaff(other);
  const row = await openAsStaff(other, reference);
  await expect(row).toContainText("1 Me too");
  await change(row, { progress: "Fixed" });
  await expect(row).toContainText("Saved.");
  await page.goto(PAGES.location);
  await page.locator("#addressInput").fill("Somewhere");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  await expect(page.locator("#nearby")).toBeHidden();
});

test("the map page still lists reports when the map cannot load", async ({ page }) => {
  await sendReport(page);
  await page.route("https://unpkg.com/**", route => route.abort());
  await page.goto(PAGES.map);
  await expect(page.locator("#mapFallback")).toBeVisible();
  await expect(page.locator(".map-report").first()).toBeVisible();
});

test("logging out forgets votes and updates on this device", async ({ page }) => {
  await sendReport(page);
  await createAccount(page, newEmail());
  expect(await page.evaluate(() => Object.keys(fixit.seen()).length)).toBe(1);
  await openMenu(page);
  await button(page, "Log out").click();
  await page.waitForURL(/loggedout|Arleia%20Page%201/);
  expect(await page.evaluate(() => localStorage.getItem("fixit-seen"))).toBeNull();
});
