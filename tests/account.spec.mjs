// accounts, guests, logging out and the menu
import { PAGES, button, createAccount, expect, fillReport, logIn, newEmail, openMenu, sendReport, test } from "./fixit.mjs";

const signedInAs = page => page.evaluate(() => fixit.account());

async function logOut(page) {
  await openMenu(page);
  await button(page, "Log out").click();
}

test("guest reports move into a new account", async ({ page }) => {
  const reference = await sendReport(page);
  await createAccount(page, newEmail());
  await expect(page.locator(".report-card")).toContainText(reference);
});

test("guest reports move into an account that already exists", async ({ page }) => {
  const email = newEmail();
  await createAccount(page, email);
  await logOut(page);
  await page.waitForURL(/Arleia%20Page%201/);
  const reference = await sendReport(page);
  await logIn(page, email);
  await page.waitForURL(/my-reports/);
  await expect(page.locator(".report-card")).toContainText(reference);
});

test("a report that will not move is named, and the log in still counts", async ({ page }) => {
  const email = newEmail();
  await createAccount(page, email);
  await logOut(page);
  await page.waitForURL(/Arleia%20Page%201/);
  const reference = await sendReport(page);
  await page.goto(PAGES.login);
  await page.route(/127\.0\.0\.1:8080.*:commit/, route => route.abort());
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("correct-horse");
  await button(page, "Log in").click();
  await expect(page.locator("#signInNote")).toContainText(reference);
  expect(await signedInAs(page)).toBe(email);
});

test("a wrong password does not lose a guest's reports", async ({ page }) => {
  const reference = await sendReport(page);
  await logIn(page, newEmail(), "wrong-password");
  await expect(page.locator("#signInNote")).toContainText("The email or password is incorrect.");

  // sessionStorage is emptied when the browser closes, so a guest must not be kept there
  const stored = await page.evaluate(() => Object.keys(sessionStorage).filter(key => key.startsWith("firebase:authUser")));
  expect(stored).toEqual([]);
  await page.goto(PAGES.reports);
  await expect(page.locator(".report-card")).toContainText(reference);
});

test("no signal is not called a wrong password", async ({ page }) => {
  await page.goto(PAGES.login);
  await page.route("http://127.0.0.1:9099/**", route => route.abort());
  await page.locator("#email").fill("jane@example.com");
  await page.locator("#password").fill("correct-horse");
  await button(page, "Log in").click();
  await expect(page.locator("#signInNote")).toContainText("could not connect");
});

test("resetting a password says the same thing for any email", async ({ page }) => {
  const email = newEmail();
  await createAccount(page, email);
  for (const typed of [email, newEmail()]) {
    await page.goto(PAGES.login);
    await page.locator("#email").fill(typed);
    await page.getByText("Forgot password?").click();
    await expect(page.locator("#forgotNote")).toHaveText("If an account uses that email, password-reset instructions have been sent.");
  }
});

test("logging out clears the account and the unfinished report", async ({ page }) => {
  const email = newEmail();
  await createAccount(page, email);
  await fillReport(page, { contact: { name: "Jane Private", email: "jane@example.com" } });
  await logOut(page);
  await expect(page.getByText("You’ve been logged out.")).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toMatch(/Jane|jane@|test-/);
  await page.goto(PAGES.reports);
  await expect(page.locator("#reportsMessage")).toContainText("You have not submitted any reports yet.");
});

test("a log out that fails says so", async ({ page }) => {
  const email = newEmail();
  await createAccount(page, email);
  await page.goto(PAGES.welcome);
  await page.goto(PAGES.issue);
  await page.route("https://www.gstatic.com/**", route => route.abort());
  await openMenu(page);
  await button(page, "Log out").click();
  await expect(button(page, "Could not log out. Try again")).toBeVisible();
  expect(await signedInAs(page)).toBe(email);
});

test("one person cannot open another person's report", async ({ page }) => {
  await sendReport(page);
  await page.getByRole("link", { name: "My reports" }).click();
  const link = await page.getByRole("link", { name: /^View / }).getAttribute("href");
  await createAccount(page, newEmail());
  await expect(page.locator(".report-card")).toHaveCount(1);
  await logOut(page);
  await page.waitForURL(/Arleia%20Page%201/);
  await createAccount(page, newEmail());
  await page.goto(new URL(link, page.url()).href);
  await expect(page.locator("#viewReportMessage")).toContainText("could not be found");
});

test("looking at My reports does not create a guest account", async ({ page }) => {
  const signUps = [];
  page.on("request", request => { if (request.url().includes("signUp")) signUps.push(request.url()); });
  await page.goto(PAGES.reports);
  await expect(page.locator("#reportsMessage")).toContainText("You have not submitted any reports yet.");
  await page.goto(`${PAGES.view}?id=${"a".repeat(20)}`);
  await expect(page.locator("#viewReportMessage")).toContainText("could not be found");
  expect(signUps).toEqual([]);
});

test("creating an account checks the fields", async ({ page }) => {
  await page.goto(PAGES.create);
  await button(page, "Create account").click();
  await expect(page.locator("#emailError")).toBeVisible();
  await page.locator("#email").fill("jane@example.com");
  await page.locator("#password").fill("short");
  await page.locator("#confirmPassword").fill("different");
  await button(page, "Create account").click();
  await expect(page.locator("#passwordErrorText")).toHaveText("Your password must be at least 8 characters.");
  await expect(page.locator("#confirmPasswordErrorText")).toHaveText("Your passwords do not match.");
});

test.describe("Continue with Google", () => {
  const google = (page, answer) => page.addInitScript(value => { window.google = value; }, answer);

  test("signs in from the log in page", async ({ page }) => {
    const email = newEmail();
    await google(page, { email });
    await page.goto(PAGES.login);
    await button(page, "Continue with Google").click();
    await page.waitForURL(/my-reports/);
    expect(await signedInAs(page)).toBe(email);
  });

  test("signs in from Welcome", async ({ page }) => {
    const email = newEmail();
    await google(page, { email });
    await page.goto(PAGES.welcome);
    await page.getByRole("link", { name: "Continue with Google" }).click();
    await page.waitForURL(/my-reports/);
    expect(await signedInAs(page)).toBe(email);
  });

  test("keeps a guest's reports, first time and every time after", async ({ page }) => {
    await google(page, { email: newEmail() });
    const first = await sendReport(page);
    await page.goto(PAGES.login);
    await button(page, "Continue with Google").click();
    await page.waitForURL(/my-reports/);
    await expect(page.locator(".report-card")).toContainText(first);

    // a guest again, with a Google account that already has a report in it
    await logOut(page);
    await page.waitForURL(/Arleia%20Page%201/);
    const second = await sendReport(page);
    await page.goto(PAGES.login);
    await button(page, "Continue with Google").click();
    await page.waitForURL(/my-reports/);
    await expect(page.locator(".report-card")).toHaveCount(2);
    await expect(page.locator("#reportsList")).toContainText(first);
    await expect(page.locator("#reportsList")).toContainText(second);
  });

  for (const [code, words] of [
    ["auth/operation-not-allowed", "Google sign-in unavailable"],
    ["auth/unauthorized-domain", "Google sign-in unavailable"],
    ["auth/popup-closed-by-user", "Google sign-in was closed"],
    ["auth/popup-blocked", "Your browser blocked the Google window"]
  ]) {
    test(`explains ${code} and lets you try something else`, async ({ page }) => {
      await google(page, { error: code });
      await page.goto(PAGES.login);
      await button(page, "Continue with Google").click();
      await expect(page.locator("#signInNote")).toContainText(words);
      await expect(button(page, "Log in")).toBeEnabled();

      await page.goto(PAGES.welcome);
      await page.getByRole("link", { name: "Continue with Google" }).click();
      await expect(page.locator("#googleNote")).toContainText(words);
    });
  }

  test("can only send people on to the staff page", async ({ page }) => {
    await google(page, { email: newEmail() });
    await page.goto(`${PAGES.login}?next=https://example.com`);
    await button(page, "Continue with Google").click();
    await page.waitForURL(/my-reports/);
    await page.goto(`${PAGES.login}?next=council`);
    await button(page, "Continue with Google").click();
    await page.waitForURL(/council/);
  });
});

test("Back from Welcome is not bounced forward by the loading screen", async ({ page }) => {
  await page.goto(PAGES.issue);
  await page.goto("/index.html");
  await page.waitForURL(/Arleia%20Page%201/);
  await page.goBack();
  await expect(page).toHaveURL(/report-issue/);
});

test("the menu opens, answers a question and closes with Escape", async ({ page }) => {
  await page.goto(PAGES.issue);
  await openMenu(page);
  const question = button(page, "Do I need an account?");
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu")).toBeHidden();
});
