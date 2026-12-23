// the report steps, from picking an issue to the reference number
import {
  PAGES, QUEEN_ST, WELLINGTON, beforeNewRules, button, createAccount, draft, expect, fillReport, logIn, newEmail,
  openMenu, picture, sendReport, test
} from "./fixit.mjs";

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

test.describe("photos", () => {
  test("the wrong kind of file is refused", async ({ page }) => {
    await page.goto(PAGES.details);
    const status = page.locator("#photoStatus");
    const choose = (name, mimeType, buffer) => page.locator("#reportPhoto").setInputFiles({ name, mimeType, buffer });
    await choose("notes.pdf", "application/pdf", Buffer.from("x"));
    await expect(status).toHaveText("Please choose a JPG or PNG image.");
    await choose("big.png", "image/png", Buffer.alloc(10 * 1024 * 1024 + 1));
    await expect(status).toHaveText("The photo must be 10 MB or smaller.");
    await choose("fake.png", "image/png", Buffer.from("x"));
    await expect(status).toContainText("could not be opened");
    await expect(page.locator("#photoPreview")).toBeHidden();
  });

  test("a photo is made smaller, sent, and shown with the report", async ({ page }) => {
    await page.goto(PAGES.welcome);
    await sendReport(page, { photo: await picture(page) });
    expect(await page.evaluate(() => fixit.photo())).toBe("");
    await expect(page.locator("#photoMissed")).toBeHidden();

    await page.getByRole("link", { name: "My reports" }).click();
    await page.getByRole("link", { name: /^View / }).click();
    const photo = page.locator("#reportPhoto");
    await expect(photo).toBeVisible();
    expect(await photo.evaluate(async image => { await image.decode(); return [image.naturalWidth, image.naturalHeight]; })).toEqual([1600, 1200]);
  });

  test("a photo can be removed, and is still there after going back", async ({ page }) => {
    await page.goto(PAGES.welcome);
    const photo = await picture(page, 300, 200);
    await fillReport(page, { photo });
    await expect(page.locator("#reviewPhoto")).toBeVisible();
    await page.goto(PAGES.details);
    await expect(page.locator("#photoImage")).toBeVisible();
    await button(page, "Remove photo").click();
    await expect(page.locator("#photoPreview")).toBeHidden();
    await page.goto(PAGES.check);
    await expect(page.locator("#reviewPhoto")).toBeHidden();
  });

  test("a very detailed photo still fits", async ({ page }) => {
    await page.goto(PAGES.details);
    const size = await page.evaluate(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 2000;
      canvas.height = 2000;
      const pen = canvas.getContext("2d");
      const noise = pen.createImageData(2000, 2000);
      for (let i = 0; i < noise.data.length; i++) noise.data[i] = i % 4 === 3 ? 255 : Math.random() * 256;
      pen.putImageData(noise, 0, 0);
      const file = await new Promise(done => canvas.toBlob(done, "image/jpeg", 0.9));
      const { shrinkPhoto } = await import("/js/photos.js");
      return (await shrinkPhoto(file)).length * 0.75;
    });
    expect(size).toBeGreaterThan(50 * 1024);
    expect(size).toBeLessThanOrEqual(600 * 1024);
  });

  test("a photo that will not send does not lose the report, and says so", async ({ page }) => {
    await page.goto(PAGES.welcome);
    await fillReport(page, { photo: await picture(page, 300, 200) });
    await page.route("http://127.0.0.1:8080/**", route => (route.request().postData() || "").includes("/photos/") ? route.abort() : route.fallback());
    await page.getByText("I confirm these details are correct").click();
    await button(page, "Send report").click();
    await page.waitForURL(/report-sent/);
    await expect(page.locator("#photoMissed")).toBeVisible();
    await expect(page.locator("#sentReference")).toHaveText(/^FX-/);
  });

  test("a guest's photo comes along when they log in", async ({ page }) => {
    const email = newEmail();
    await createAccount(page, email);
    await openMenu(page);
    await button(page, "Log out").click();
    await page.waitForURL(/Arleia%20Page%201/);
    await sendReport(page, { photo: await picture(page, 300, 200) });
    await logIn(page, email);
    await page.waitForURL(/my-reports/);
    await page.getByRole("link", { name: /^View / }).click();
    await expect(page.locator("#reportPhoto")).toBeVisible();
  });
});

test("everything still works before the new database rules are published", async ({ page }) => {
  await beforeNewRules(page);
  await page.goto(PAGES.welcome);
  const photo = await picture(page, 300, 200);
  await page.goto(PAGES.details);
  await page.locator("#reportPhoto").setInputFiles({ name: "hole.png", mimeType: "image/png", buffer: photo });
  await expect(page.locator("#photoStatus")).toContainText("not sent with reports yet");

  await sendReport(page);
  await page.getByRole("link", { name: "My reports" }).click();
  await page.getByRole("link", { name: /^View / }).click();
  await expect(page.locator("#reportTracker li")).toHaveCount(3);
  await createAccount(page, newEmail());
  await expect(page.locator(".report-card")).toHaveCount(1);

  await page.goto(PAGES.map);
  await expect(page.locator("#mapMessage")).toContainText("not switched on yet");
  await page.goto(PAGES.council);
  await expect(page.locator("#staffMessageText")).toContainText("not on the staff list");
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

  test("street suggestions come from our own list and can be picked with the keyboard", async ({ page, map }) => {
    await page.goto(PAGES.location);
    await page.locator("#addressInput").pressSequentially("queen st");
    await expect(page.getByRole("option").first()).toHaveText("Queen Street, Auckland Central");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#addressInput")).toHaveValue("Queen Street, Auckland Central");
    expect((await draft(page)).lat).toBeCloseTo(-36.854, 2);
    expect(map.asked).toEqual([]);
  });

  test("short forms, macrons and unit numbers are understood", async ({ page }) => {
    await page.goto(PAGES.location);
    for (const [typed, expected] of [
      ["mt eden rd", /^Mount Eden Road, /],
      ["Ōtāhuhu queen", "Queen Street, Ōtāhuhu"],
      ["otahuhu queen", "Queen Street, Ōtāhuhu"],
      ["3/14a saint heliers bay", "3/14a St Heliers Bay Road, Saint Heliers"]
    ]) {
      await page.locator("#addressInput").fill(typed);
      await expect(page.getByRole("option").first(), typed).toHaveText(expected);
    }
  });

  test("picking a house number finds the house", async ({ page, map }) => {
    map.search = async () => [{ lat: "-36.843500", lon: "174.766500", address: { house_number: "12", road: "Queen Street" } }];
    await page.goto(PAGES.location);
    await page.locator("#addressInput").fill("12 queen street");
    await page.getByRole("option", { name: "12 Queen Street, Auckland Central" }).click();
    await expect.poll(async () => (await draft(page)).lat).toBe(-36.8435);
    expect(map.asked.length).toBe(1);
    await expect(page.locator("#gpsNote")).toBeHidden();
  });

  test("a house number nobody knows goes to the street and says so", async ({ page, map }) => {
    const wrong = [{ road: "Queen Street" }, { house_number: "9999", road: "Richmond Road" }, { house_number: "271", road: "Queen Street" }];
    for (const answer of [[], null, wrong.map(address => ({ lat: "-36.9", lon: "174.7", address }))]) {
      map.search = async () => answer;
      await page.goto(PAGES.location);
      await page.locator("#addressInput").fill("");
      await page.locator("#addressInput").fill("9999 queen street");
      await page.getByRole("option", { name: "9999 Queen Street, Auckland Central" }).click();
      await expect(page.locator("#gpsNoteTitle")).toHaveText("We found the street, but not the number");
      expect((await draft(page)).lat).toBeCloseTo(-36.852, 1);
    }
  });

  test("typing a full address without picking it finds the right street", async ({ page, map }) => {
    // the real service answers this one with a supermarket on Richmond Road if the suburb is left in
    map.search = async url => url.searchParams.get("q") === "150 Ponsonby Road"
      ? [{ lat: "-36.855598", lon: "174.746165" }] : [{ lat: "-36.854214", lon: "174.731543", address: { house_number: "271", road: "Richmond Road" } }];
    await page.goto(PAGES.location);
    await page.locator("#addressInput").fill("150 Ponsonby Rd, Grey Lynn");
    await button(page, "Continue").click();
    await page.waitForURL(/report-details/);
    expect((await draft(page)).lat).toBe(-36.855598);
  });

  test("a guess at a house number is called a guess", async ({ page, map }) => {
    map.search = async () => [{ lat: "-36.854214", lon: "174.731543", address: { house_number: "271", road: "Richmond Road" } }];
    await page.goto(PAGES.location);
    await page.locator("#addressInput").fill("150 Nowhere Street");
    await button(page, "Continue").click();
    await expect(page.locator("#gpsNoteTitle")).toHaveText("We could not find that house number");
    await expect(page).toHaveURL(/report-location/);
  });

  test("landmarks still come from the map service, and the list stays closed after leaving", async ({ page, map }) => {
    map.suggest = async () => [["Sky Tower", -36.8484, 174.7622], ["Sky Tower Cafe", -36.8485, 174.7623]];
    await page.goto(PAGES.location);
    await page.locator("#addressInput").fill("sky tower");
    await expect(page.getByRole("option")).toHaveCount(2);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    expect((await draft(page)).lat).toBe(-36.8484);

    // leaving before the suggestions arrive must not open the list again
    map.suggest = async () => { await new Promise(done => setTimeout(done, 400)); return [["Late", -36.8, 174.7]]; };
    await page.locator("#addressInput").fill("sky tow");
    await page.waitForTimeout(350);
    await page.locator("#landmarkInput").focus();
    await page.waitForTimeout(700);
    await expect(page.locator("#addressList")).toBeHidden();
  });

  test("suggestions still work when the street list will not load", async ({ page, map }) => {
    await page.route("**/assets/streets.json", route => route.abort());
    map.suggest = async () => [["Queen Street", -36.8484, 174.7633]];
    await page.goto(PAGES.location);
    await page.locator("#addressInput").fill("queen");
    await expect(page.getByRole("option")).toHaveText(["Queen Street"]);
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
