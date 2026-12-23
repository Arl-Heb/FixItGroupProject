// what every test needs: the site joined up to a practice copy of Firebase, and
// stand-ins for the map services. Anything else on the internet is blocked, so a
// test can never touch the live database or bother the free map services
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test as base, expect } from "@playwright/test";

const MODULES = join(import.meta.dirname, "node_modules");
const SDK = /^https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/(real\/)?(firebase-[a-z-]+\.js)$/;

// the real Firebase code with one change each: use the practice project
const PRACTICE = {
  "firebase-app.js": `
    export * from "./real/firebase-app.js";
    import { initializeApp as real } from "./real/firebase-app.js";
    export const initializeApp = config => real({ ...config, projectId: "demo-fixit" });`,
  "firebase-auth.js": `
    export * from "./real/firebase-auth.js";
    import { connectAuthEmulator, getAuth as realGet, initializeAuth as realStart,
             GoogleAuthProvider, linkWithCredential, signInWithCredential } from "./real/firebase-auth.js";
    const practice = auth => { connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); return auth; };
    export const getAuth = app => practice(realGet(app));
    export const initializeAuth = (app, options) => practice(realStart(app, options));

    // stands in for the Google window. Tests set window.google to who is signing in, or an error
    function choose() {
      if (window.google.error) throw Object.assign(new Error(window.google.error), { code: window.google.error });
      const token = JSON.stringify({ sub: window.google.email, email: window.google.email, email_verified: true });
      return [GoogleAuthProvider.credential(token), token];
    }
    export const signInWithPopup = async auth => signInWithCredential(auth, choose()[0]);
    export const linkWithPopup = async user => {
      const [credential, oauthIdToken] = choose();
      try {
        return await linkWithCredential(user, credential);
      } catch (error) {
        // the real window hands these back with the error
        error.customData = { ...error.customData, _tokenResponse: { oauthIdToken, providerId: "google.com" } };
        throw error;
      }
    };`
};
for (const name of ["firebase-firestore.js", "firebase-firestore-lite.js"]) {
  PRACTICE[name] = `
    export * from "./real/${name}";
    import { connectFirestoreEmulator, getFirestore as real } from "./real/${name}";
    export const getFirestore = app => { const db = real(app); connectFirestoreEmulator(db, "127.0.0.1", 8080); return db; };`;
}

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const OPEN = { "Access-Control-Allow-Origin": "*" };

// places the stand-in address services know about
export const QUEEN_ST = { lat: "-36.848460", lon: "174.763330" };
export const WELLINGTON = { lat: "-41.286460", lon: "174.776236" };

export const test = base.extend({
  // things a test can change part way through
  map: async ({}, use) => {
    await use({
      search: async () => [QUEEN_ST],
      reverse: async () => ({ address: { house_number: "1", road: "Queen Street", suburb: "Auckland Central" } }),
      suggest: async () => [],
      asked: []
    });
  },

  page: async ({ page, map }, use) => {
    const check = await wire(page, map);
    await use(page);
    check();
  },

  // a second person on another device, for tests that need two
  other: async ({ browser, contextOptions, baseURL, map }, use) => {
    const context = await browser.newContext({ ...contextOptions, baseURL, locale: "en-NZ", timezoneId: "Pacific/Auckland" });
    const page = await context.newPage();
    const check = await wire(page, map);
    await use(page);
    check();
    await context.close();
  }
});

async function wire(page, map) {
  const problems = [];
  const blocked = [];

  await page.route(url => url.hostname !== "127.0.0.1", async route => {
    const url = new URL(route.request().url());
    const json = body => route.fulfill({ json: body, headers: OPEN }).catch(() => {});

    const sdk = url.href.match(SDK);
    if (sdk) {
      const body = sdk[1] ? await readFile(join(MODULES, "firebase", sdk[2]), "utf8") : PRACTICE[sdk[2]];
      return route.fulfill({ contentType: "text/javascript", headers: OPEN, body });
    }
    if (url.hostname === "unpkg.com") {
      return route.fulfill({ path: join(MODULES, url.pathname.replace("@1.9.4", "")), headers: OPEN });
    }
    if (url.hostname === "nominatim.openstreetmap.org") {
      map.asked.push(url);
      const answer = await map[url.pathname.slice(1)](url);
      // it knows every house, unless a test says otherwise
      const [, number, road] = (url.searchParams.get("q") || "").match(/^(\d+\w*) ([^,]+)/) || [];
      if (!answer) return route.abort().catch(() => {});
      return json(Array.isArray(answer) ? answer.map(place => ({ address: { house_number: number, road }, ...place })) : answer);
    }
    if (url.hostname === "photon.komoot.io") {
      const found = await map.suggest(url);
      return json({
        features: found.map(([name, lat, lng]) => ({ properties: { name }, geometry: { coordinates: [lng, lat] } }))
      });
    }
    if (url.hostname.endsWith("tile.openstreetmap.org")) return route.fulfill({ body: PIXEL, contentType: "image/png" });
    if (url.hostname === "fonts.googleapis.com") return route.fulfill({ body: "", contentType: "text/css" });

    blocked.push(url.href);
    return route.abort();
  });

  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => {
    if (message.text().includes("Content Security Policy")) problems.push(message.text());
  });

  return () => {
    expect(problems, "errors on the page").toEqual([]);
    expect(blocked, "unexpected requests to other sites").toEqual([]);
  };
}

export { expect };

export const PAGES = {
  welcome: "/Arleia Page 1/index.html",
  splash: "/Arleia Page 2/splash.html",
  issue: "/Arleia Page 3/report-issue.html",
  location: "/Arleia Page 4/report-location.html",
  login: "/Arleia Page 5/login.html",
  sent: "/Bradley Page 1/report-sent.html",
  reports: "/Bradley Page 2/my-reports.html",
  view: "/Bradley Page 3/view-report.html",
  create: "/Bradley Page 4/create-account.html",
  details: "/Georgia Page 1/report-details.html",
  contact: "/Georgia Page 2/report-contact.html",
  check: "/Georgia Page 3/report-check.html",
  map: "/Arleia Page 6/reports-map.html",
  council: "/Arleia Page 7/council.html"
};

export const button = (page, name) => page.getByRole("button", { name, exact: true });
export const draft = page => page.evaluate(() => fixit.all());
export const newEmail = () => `test-${crypto.randomUUID()}@example.com`;
export const PASSWORD = "correct-horse";

// goes from step 1 to the review page the way a person would
export async function fillReport(page, { issue = "Pothole or road damage", kind, address = "1 Queen Street", description = "Big hole by the crossing", photo, contact = {} } = {}) {
  await page.goto(PAGES.issue);
  await page.getByText(issue, { exact: true }).click();
  if (kind) await page.getByText(kind, { exact: true }).click();
  await button(page, "Continue").click();

  await page.waitForURL(/report-location/);
  await page.locator("#addressInput").fill(address);
  await button(page, "Continue").click();

  await page.waitForURL(/report-details/);
  await page.locator("#reportDescription").fill(description);
  if (photo) await page.locator("#reportPhoto").setInputFiles({ name: "hole.png", mimeType: "image/png", buffer: photo });
  await button(page, "Continue").click();

  await page.waitForURL(/report-contact/);
  if (contact.name) await page.locator("#contactName").fill(contact.name);
  if (contact.email) await page.locator("#contactEmail").fill(contact.email);
  await button(page, "Continue").click();
  await page.waitForURL(/report-check/);
}

export async function sendReport(page, answers) {
  await fillReport(page, answers);
  await page.getByText("I confirm these details are correct").click();
  await button(page, "Send report").click();
  await page.waitForURL(/report-sent/);
  await expect(page.locator("#sentReference")).toHaveText(/^FX-[A-Z0-9]{6}$/);
  return page.locator("#sentReference").textContent();
}

export async function createAccount(page, email) {
  await page.goto(PAGES.create);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(PASSWORD);
  await page.locator("#confirmPassword").fill(PASSWORD);
  await button(page, "Create account").click();
  await page.waitForURL(/my-reports/);
}

export async function logIn(page, email, password = PASSWORD) {
  await page.goto(PAGES.login);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await button(page, "Log in").click();
}

export async function openMenu(page) {
  await button(page, "Menu").click();
  await expect(page.locator("#menu.is-open")).toBeVisible();
}

// a different spot in Auckland each time, so tests running together do not find
// each other's reports
export const newSpot = () => ({
  lat: (-36.92 + Math.random() * 0.13).toFixed(6),
  lon: (174.66 + Math.random() * 0.2).toFixed(6)
});

// a real picture, drawn in the browser
export async function picture(page, width = 2400, height = 1800) {
  const link = await page.evaluate(([w, h]) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const pen = canvas.getContext("2d");
    pen.fillStyle = "#357";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#fc3";
    pen.fillRect(w / 4, h / 4, w / 2, h / 2);
    return canvas.toDataURL("image/png");
  }, [width, height]);
  return Buffer.from(link.split(",")[1], "base64");
}

// the live database refuses the map and photos until the new rules are published
export async function beforeNewRules(page) {
  await page.route("http://127.0.0.1:8080/**", async route => {
    const request = route.request();
    if (/publicReports|\/photos\/|\/staff\//.test(request.url() + request.postData())) {
      return route.fulfill({ status: 403, headers: OPEN, json: { error: { code: 403, status: "PERMISSION_DENIED", message: "no" } } });
    }
    return route.fallback();
  });
}

// signs in someone new and puts them on the staff list, the way an admin would in the console
export async function becomeStaff(page) {
  await createAccount(page, newEmail());
  await page.goto(PAGES.council);
  const id = await page.locator(".staff-id").textContent();
  const answer = await fetch(`http://127.0.0.1:8080/v1/projects/demo-fixit/databases/(default)/documents/staff/${id}`, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { name: { stringValue: "Test staff" } } })
  });
  expect(answer.ok).toBe(true);
  await page.reload();
  await expect(page.locator("#staff")).toBeVisible();
}

// finds a report on the staff page and opens it
export async function openAsStaff(page, reference) {
  await page.goto(PAGES.council);
  await page.getByRole("button", { name: /All$/ }).click();
  await page.locator("#search").fill(reference);
  const row = page.locator(".staff-report");
  await expect(row).toHaveCount(1);
  await row.locator(".staff-report__top").click();
  return row;
}

// fills in the form under a report on the staff page and saves it
export async function change(row, { progress, team, message }) {
  if (team) await row.getByLabel("Team").selectOption(team);
  if (progress) await row.getByLabel("Progress").selectOption(progress);
  if (message) await row.getByLabel("Message to the person who sent it").fill(message);
  await row.getByRole("button", { name: "Save changes" }).click();
}
