// firestore.rules, tried directly, the way someone skipping the website would
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "@playwright/test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  arrayUnion, Bytes, collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, increment, serverTimestamp, setDoc, setLogLevel,
  Timestamp, updateDoc, writeBatch
} from "firebase/firestore";

const report = {
  referenceNumber: "FX-ABC123", issueType: "Graffiti", address: "1 Queen Street", landmark: "", description: "Tags",
  latitude: -36.8, longitude: 174.7, contactName: "", contactEmail: "", contactPhone: "", wantsUpdates: false,
  status: "Received", latestMessage: "Report has been received.", createdAt: Timestamp.fromMillis(0),
  statusHistory: [{ status: "Received by Council", at: Timestamp.fromMillis(0) }]
};

// being refused is the point of most of these, so it does not need to be printed
setLogLevel("silent");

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

const pin = {
  issueType: "Graffiti", latitude: -36.8, longitude: 174.7, status: "Received", createdAt: serverTimestamp(), votes: 0
};
const at = (user, ...path) => doc(user.firestore(), ...path);

async function hire(name) {
  await rules.withSecurityRulesDisabled(admin => setDoc(doc(admin.firestore(), "staff", name), { name }));
  return rules.authenticatedContext(name);
}

test("nobody can add themselves to the staff list or look through it", async () => {
  const jane = rules.authenticatedContext("jane");
  const boss = await hire("boss");
  await assertFails(setDoc(at(jane, "staff", "jane"), { name: "Jane" }));
  await assertSucceeds(getDoc(at(jane, "staff", "jane")));
  await assertFails(getDoc(at(jane, "staff", "boss")));
  await assertFails(getDocs(collection(boss.firestore(), "staff")));
  await assertFails(setDoc(at(boss, "staff", "friend"), { name: "Friend" }));
});

test("staff can see and move along every report, but not rewrite one", async () => {
  const jane = rules.authenticatedContext("jane");
  const boss = await hire("boss");
  await setDoc(place(jane, "work"), report);

  await assertFails(getDocs(collectionGroup(jane.firestore(), "reports")));
  await assertFails(getDocs(collectionGroup(rules.unauthenticatedContext().firestore(), "reports")));
  await assertSucceeds(getDocs(collectionGroup(boss.firestore(), "reports")));

  const entry = { status: "In progress", at: Timestamp.now() };
  await assertSucceeds(updateDoc(place(boss, "work"), { status: "In progress", assignedTo: "Stormwater", latestMessage: "On it", statusHistory: arrayUnion(entry) }));
  for (const change of [
    { description: "Changed" }, { contactEmail: "new@example.com" }, { status: "Hacked" }, { statusHistory: [] },
    { latestMessage: "x".repeat(1001) }, { assignedTo: 5 }, { extra: true }
  ]) await assertFails(updateDoc(place(boss, "work"), change));
  await assertFails(deleteDoc(place(boss, "work")));
  await assertFails(updateDoc(place(jane, "work"), { status: "Fixed" }));
});

test("a photo is private, has to go with a report, and cannot be too big", async () => {
  const jane = rules.authenticatedContext("jane");
  const sam = rules.authenticatedContext("sam");
  const boss = await hire("boss");
  const image = Bytes.fromUint8Array(new Uint8Array(1000));
  const photo = (user, id, name = "main") => at(user, "users", "jane", "reports", id, "photos", name);

  await assertFails(setDoc(photo(jane, "no-report"), { image }));
  await setDoc(place(jane, "photo"), report);
  await assertFails(setDoc(photo(sam, "photo"), { image }));
  await assertFails(setDoc(photo(jane, "photo", "second"), { image }));
  await assertFails(setDoc(photo(jane, "photo"), { image, name: "x" }));
  await assertFails(setDoc(photo(jane, "photo"), { image: "text" }));
  await assertFails(setDoc(photo(jane, "photo"), { image: Bytes.fromUint8Array(new Uint8Array(700 * 1024 + 1)) }));
  await assertSucceeds(setDoc(photo(jane, "photo"), { image }));
  await assertFails(setDoc(photo(jane, "photo"), { image }));
  await assertSucceeds(getDoc(photo(jane, "photo")));
  await assertSucceeds(getDoc(photo(boss, "photo")));
  await assertFails(getDoc(photo(sam, "photo")));
  await assertFails(getDoc(photo(rules.unauthenticatedContext(), "photo")));
});

test("the map only takes real reports, and nothing private", async () => {
  const jane = rules.authenticatedContext("jane");
  const sam = rules.authenticatedContext("sam");
  await setDoc(place(jane, "pinned"), report);
  const pinned = user => at(user, "publicReports", "pinned");

  await assertFails(setDoc(at(jane, "publicReports", "made-up"), pin));
  await assertFails(setDoc(pinned(sam), pin));
  for (const change of [
    { description: "Tags" }, { issueType: "My neighbour" }, { issueType: "Fallen tree" }, { latitude: -36.9 },
    { status: "Fixed" }, { votes: 50 }, { createdAt: Timestamp.fromMillis(0) }
  ]) await assertFails(setDoc(pinned(jane), { ...pin, ...change }));
  await assertSucceeds(setDoc(pinned(jane), pin));

  await assertSucceeds(getDocs(collection(rules.unauthenticatedContext().firestore(), "publicReports")));
  await assertFails(updateDoc(pinned(jane), { status: "Fixed" }));
  await assertFails(deleteDoc(pinned(jane)));

  const boss = await hire("boss");
  await assertSucceeds(updateDoc(pinned(boss), { status: "Fixed" }));
  await assertFails(updateDoc(pinned(boss), { latitude: 0 }));
  await assertFails(updateDoc(pinned(boss), { votes: 100 }));
});

test("one vote each, and the count cannot be made up", async () => {
  const jane = rules.authenticatedContext("jane");
  const sam = rules.authenticatedContext("sam");
  await setDoc(place(jane, "popular"), report);
  await setDoc(at(jane, "publicReports", "popular"), pin);

  const vote = (user, name, by, { add = by > 0, remove = by < 0 } = {}) => {
    const batch = writeBatch(user.firestore());
    const own = at(user, "publicReports", "popular", "votes", name);
    if (add) batch.set(own, { at: serverTimestamp() });
    if (remove) batch.delete(own);
    if (by) batch.update(at(user, "publicReports", "popular"), { votes: increment(by) });
    return batch.commit();
  };
  await assertFails(vote(sam, "sam", 1, { add: false }));
  await assertFails(vote(sam, "sam", 5));
  await assertFails(vote(sam, "jane", 1));
  await assertFails(vote(sam, "sam", 0, { add: true }));
  await assertFails(vote(sam, "sam", -1));
  await assertFails(vote(rules.unauthenticatedContext(), "sam", 1));
  await assertSucceeds(vote(sam, "sam", 1));
  await assertFails(vote(sam, "sam", 1));
  await assertFails(getDoc(at(jane, "publicReports", "popular", "votes", "sam")));
  await assertFails(vote(sam, "sam", 0, { remove: true }));
  await assertSucceeds(vote(sam, "sam", -1));
});
