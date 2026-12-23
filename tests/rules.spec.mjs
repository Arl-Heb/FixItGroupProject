// firestore.rules, tried directly, the way someone skipping the website would
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "@playwright/test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, Timestamp, updateDoc } from "firebase/firestore";

const report = {
  referenceNumber: "FX-ABC123", issueType: "Graffiti", address: "1 Queen Street", landmark: "", description: "Tags",
  latitude: -36.8, longitude: 174.7, contactName: "", contactEmail: "", contactPhone: "", wantsUpdates: false,
  status: "Received", latestMessage: "Report has been received.", createdAt: Timestamp.fromMillis(0),
  statusHistory: [{ status: "Received by Council", at: Timestamp.fromMillis(0) }]
};

let rules;
test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  rules = await initializeTestEnvironment({
    projectId: "demo-rules",
    firestore: { host: "127.0.0.1", port: 8080, rules: await readFile(join(import.meta.dirname, "..", "firestore.rules"), "utf8") }
  });
});
test.afterAll(() => rules.cleanup());

const place = (user, id) => doc(user.firestore(), "users", "jane", "reports", id);

test("only the owner can read or add a report, and nobody can change one", async () => {
  const jane = rules.authenticatedContext("jane");
  const sam = rules.authenticatedContext("sam");
  const nobody = rules.unauthenticatedContext();

  await assertSucceeds(setDoc(place(jane, "one"), report));
  await assertSucceeds(getDoc(place(jane, "one")));
  for (const other of [sam, nobody]) {
    await assertFails(getDoc(place(other, "one")));
    await assertFails(setDoc(place(other, "two"), report));
  }
  await assertFails(updateDoc(place(jane, "one"), { status: "Fixed" }));
  await assertFails(deleteDoc(place(jane, "one")));
  await assertFails(setDoc(doc(jane.firestore(), "anything", "else"), { a: 1 }));
});

test("a report has to look like one", async () => {
  const jane = rules.authenticatedContext("jane");
  const wrong = {
    "too long": { description: "x".repeat(501) },
    "empty address": { address: "" },
    "extra field": { isAdmin: true },
    "wrong type": { wantsUpdates: "yes" },
    "off the map": { latitude: 200 },
    "made-up status": { status: "Hacked" },
    "from the future": { createdAt: Timestamp.fromMillis(Date.now() + 86400000) }
  };
  for (const [name, change] of Object.entries(wrong)) {
    await assertFails(setDoc(place(jane, name), { ...report, ...change }));
  }
  const { landmark, ...missing } = report;
  await assertFails(setDoc(place(jane, "missing"), missing));
  await assertSucceeds(setDoc(place(jane, "no pin"), { ...report, latitude: null, longitude: null }));
});
