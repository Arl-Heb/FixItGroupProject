// the report steps, from picking an issue to the reference number
import { PAGES, QUEEN_ST, WELLINGTON, button, draft, expect, fillReport, sendReport, test } from "./fixit.mjs";

test("a guest can send a report and find it again", async ({ page }) => {
  const reference = await sendReport(page, { contact: { name: "Jane", email: "jane@example.com" } });
  await expect(page.locator("#sentIssue")).toHaveText("Pothole or road damage");
  await expect(page.locator("#sentAddress")).toHaveText("1 Queen Street");

  await page.getByRole("link", { name: "My reports" }).click();
  await expect(page.locator(".report-card")).toHaveCount(1);
  await page.getByRole("link", { name: /^View / }).click();
  await expect(page.locator("#reportReference")).toHaveText(reference);
  await expect(page.locator("#reportDescription")).toHaveText("Big hole by the crossing");
  await expect(page.locator("#reportHistory time")).toHaveAttribute("datetime",
    new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(new Date()));
});

test("answers stay out of the address bar", async ({ page }) => {
  const visited = [];
  page.on("framenavigated", frame => visited.push(decodeURIComponent(frame.url())));
  await fillReport(page);
  expect(visited.filter(url => /\?.*=/.test(url))).toEqual([]);
});

test("contact details are not left in the browser after sending", async ({ page }) => {
  await sendReport(page, { contact: { name: "Jane Private", email: "jane@example.com" } });
  expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toMatch(/Jane|jane@/);
});

test("editing an issue from the second list keeps the choice", async ({ page }) => {
  await fillReport(page, { issue: "Other community issue", kind: "Fallen tree" });
  await expect(page.locator("#reviewIssue")).toHaveText("Fallen tree");
  await page.getByRole("link", { name: "Edit" }).first().click();
  await expect(page.locator('input[value="Other community issue"]')).toBeChecked();
  await expect(page.locator('input[value="Fallen tree"]')).toBeChecked();
});

test("a link can start on an issue from either list", async ({ page }) => {
  await page.goto(`${PAGES.issue}?issue=Graffiti`);
  await expect(page.locator('input[value="Graffiti"]')).toBeChecked();
  await page.goto(`${PAGES.issue}?issue=Blocked drain`);
  await expect(page.locator('input[value="Blocked drain"]')).toBeChecked();
});

test("Continue asks for what is missing", async ({ page }) => {
  await page.goto(PAGES.issue);
  await button(page, "Continue").click();
  await expect(page.locator("#issueError")).toBeVisible();
  await page.getByText("Other community issue").click();
  await button(page, "Continue").click();
  await expect(page.locator("#otherTypeError")).toBeVisible();
  await page.getByText("Something else").click();
  await button(page, "Continue").click();
  await expect(page.locator("#otherError")).toBeVisible();

  await page.goto(PAGES.location);
  await button(page, "Continue").click();
  await expect(page.locator("#addressError")).toBeVisible();
});

test("a description made of spaces is not accepted", async ({ page }) => {
  await page.goto(PAGES.details);
  await page.locator("#reportDescription").fill("     ");
  await button(page, "Continue").click();
  await expect(page).toHaveURL(/report-details/);
  await page.locator("#reportDescription").fill("  A real one  ");
  await button(page, "Continue").click();
  await page.waitForURL(/report-contact/);
  expect((await draft(page)).description).toBe("A real one");
});

test("the description is still there after going back", async ({ page }) => {
  await page.goto(PAGES.details);
  await page.locator("#reportDescription").fill("Half finished");
  await page.goto(PAGES.issue);
  await page.goto(PAGES.details);
  await expect(page.locator("#reportDescription")).toHaveValue("Half finished");
  await expect(page.locator("#detailsCount")).toHaveText("13 / 500 characters");
});

test("the photo check refuses the wrong kind of file and says photos are not sent", async ({ page }) => {
  await page.goto(PAGES.details);
  const status = page.locator("#photoStatus");
  await page.locator("#reportPhoto").setInputFiles({ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
  await expect(status).toHaveText("Please choose a JPG or PNG image.");
  await page.locator("#reportPhoto").setInputFiles({ name: "big.png", mimeType: "image/png", buffer: Buffer.alloc(10 * 1024 * 1024 + 1) });
  await expect(status).toHaveText("The photo must be 10 MB or smaller.");
  await page.locator("#reportPhoto").setInputFiles({ name: "hole.png", mimeType: "image/png", buffer: Buffer.from("x") });
  await expect(status).toContainText("not sent with reports yet");
});

test("asking for updates needs an email or phone number", async ({ page }) => {
  await page.goto(PAGES.contact);
  await page.getByText("Send me updates about this report").click();
  await button(page, "Continue").click();
  await expect(page.locator("#updatesError")).toBeVisible();
  await page.locator("#contactPhone").fill("021 123 4567");
  await button(page, "Continue").click();
  await page.waitForURL(/report-check/);
});

test("losing signal while sending keeps the draft and lets you try again", async ({ page }) => {
  await fillReport(page);
  await page.getByText("I confirm these details are correct").click();
  const down = route => route.abort();
  await page.route("http://127.0.0.1:8080/**", down);
  await button(page, "Send report").click();
  await expect(page.locator("#submitError")).toBeVisible();
  expect((await draft(page)).address).toBe("1 Queen Street");
  await page.unroute("http://127.0.0.1:8080/**", down);
  await button(page, "Send report").click();
  await page.waitForURL(/report-sent/);
});

test("Back after sending does not return to an empty review page", async ({ page }) => {
  await sendReport(page);
  await page.goBack();
  await expect(page).not.toHaveURL(/report-check/);
});

test.describe("location", () => {
  test("pressing Continue straight after typing still saves the spot", async ({ page, map }) => {
    map.search = async () => { await new Promise(done => setTimeout(done, 700)); return [QUEEN_ST]; };
    await page.goto(PAGES.location);
    await page.locator("#addressInput").fill("1 Queen Street");
    await button(page, "Continue").click();
    await page.waitForURL(/report-details/);
    expect(await draft(page)).toMatchObject({ address: "1 Queen Street", lat: -36.84846, lng: 174.76333 });
  });

  test("a slow answer for an old address does not move the pin", async ({ page, map }) => {
    map.search = async url => {
      const first = url.searchParams.get("q") === "First";
      await new Promise(done => setTimeout(done, first ? 1200 : 50));
      return [first ? { lat: "-36.9", lon: "174.7" } : QUEEN_ST];
    };
    await page.goto(PAGES.location);
    await page.locator("#addressInput").fill("First");
    await page.keyboard.press("Enter");
    await page.locator("#addressInput").fill("Second");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await draft(page)).lat).toBe(-36.84846);
    await page.waitForTimeout(1500);
    expect((await draft(page)).lat).toBe(-36.84846);
  });

  test("Enter then leaving the box asks the map service once", async ({ page, map }) => {
    await page.goto(PAGES.location);
    await page.locator("#addressInput").pressSequentially("1 Queen Street");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await draft(page)).lat).toBe(-36.84846);
    await page.locator("#landmarkInput").click();
    await page.waitForTimeout(300);
    expect(map.asked.length).toBe(1);
  });

  test("an address that is not on the map warns about the old pin", async ({ page, map }) => {
    await page.goto(PAGES.location);
    await page.locator("#map").click({ position: { x: 60, y: 60 } });
    await expect(page.locator("#addressInput")).toHaveValue("1 Queen Street, Auckland Central");
    map.search = async () => [];
    await page.locator("#addressInput").fill("Nowhere at all");
    await button(page, "Continue").click();
    await expect(page.locator("#gpsNoteTitle")).toHaveText("We could not find that address on the map");
    await expect(page).toHaveURL(/report-location/);
    await button(page, "Continue").click();
    await page.waitForURL(/report-details/);
  });

  test("a spot outside Auckland gets a warning before moving on", async ({ page, map }) => {
    map.search = async url => url.searchParams.has("bounded") ? [] : [WELLINGTON];
    await page.goto(PAGES.location);
    await page.locator("#addressInput").fill("Cuba Street");
    await button(page, "Continue").click();
    await expect(page.locator("#areaNote")).toBeVisible();
    await button(page, "Continue").click();
    await page.waitForURL(/report-details/);
  });

  test("suggestions can be picked with the keyboard and stay closed afterwards", async ({ page, map }) => {
    map.suggest = async () => [["Queen Street", -36.8484, 174.7633], ["Queens Wharf", -36.8425, 174.7689]];
    await page.goto(PAGES.location);
    await page.locator("#addressInput").pressSequentially("queen");
    await expect(page.getByRole("option")).toHaveCount(2);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#addressInput")).toHaveValue("Queens Wharf");
    expect((await draft(page)).lat).toBe(-36.8425);

    // leaving before the suggestions arrive must not open the list again
    map.suggest = async () => { await new Promise(done => setTimeout(done, 400)); return [["Late", -36.8, 174.7]]; };
    await page.locator("#addressInput").fill("quee");
    await page.waitForTimeout(350);
    await page.locator("#landmarkInput").focus();
    await page.waitForTimeout(700);
    await expect(page.locator("#addressList")).toBeHidden();
  });

  test("the pin moves with the arrow keys and finds the address", async ({ page }) => {
    await page.goto(PAGES.location);
    await page.locator(".map-pin").focus();
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("#addressInput")).toHaveValue("1 Queen Street, Auckland Central");
    expect((await draft(page)).lat).toBeCloseTo(-36.85205, 5);
  });

  test("the location button works, and explains when it is blocked", async ({ page, context }) => {
    await page.goto(PAGES.location);
    await button(page, "Use my current location").click();
    await expect(page.locator("#gpsNoteTitle")).toHaveText("Location is turned off");
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: -36.8509, longitude: 174.7645 });
    await button(page, "Use my current location").click();
    await expect(page.locator("#gpsNoteTitle")).toHaveText("Found you");
    expect((await draft(page)).lat).toBe(-36.8509);
  });

  test("without the map you can still type an address", async ({ page }) => {
    await page.route("https://unpkg.com/**", route => route.abort());
    await page.goto(PAGES.location);
    await expect(page.locator("#mapFallback")).toBeVisible();
    await page.locator("#addressInput").fill("1 Queen Street");
    await button(page, "Continue").click();
    await page.waitForURL(/report-details/);
  });
});
