import { initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  linkWithCredential,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

// Bradley's Web API - Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDnaPJe7ikMWUu4Np9yuKAuxS8i7cktjO4",
  authDomain: "fixit-7886d.firebaseapp.com",
  projectId: "fixit-7886d",
  storageBucket: "fixit-7886d.firebasestorage.app",
  messagingSenderId: "403469305186",
  appId: "1:403469305186:web:9379af2e2e47576645d83b",
  measurementId: "G-BEB03VZFCZ"
};

let services;

// start the account and database services once, then reuse them on every page
function getServices() {
  if (!services) {
    const app = initializeApp(firebaseConfig);
    services = {
      auth: getAuth(app),
      db: getFirestore(app)
    };
  }

  return services;
}

// wait for the browser to finish restoring any account that was already signed in
function waitForInitialAuth(auth) {
  return new Promise(function (resolve, reject) {
    let stopListening = function () {};
    stopListening = onAuthStateChanged(auth, function (user) {
      stopListening();
      resolve(user);
    }, reject);
  });
}

// use the current account, or quietly make a guest account if there is not one yet
async function getUser() {
  const { auth } = getServices();
  const existingUser = auth.currentUser || await waitForInitialAuth(auth);

  if (existingUser) return existingUser;

  const credential = await signInAnonymously(auth);
  return credential.user;
}

// create a new account, or turn the current guest account into a permanent one
export async function createAccount(email, password, fullName) {
  const { auth } = getServices();
  const currentUser = auth.currentUser || await waitForInitialAuth(auth);
  let userCredential;

  // Keep the same user ID when a guest creates an account, so their reports stay with them.
  if (currentUser && currentUser.isAnonymous) {
    const credential = EmailAuthProvider.credential(email, password);
    userCredential = await linkWithCredential(currentUser, credential);
  } else if (!currentUser) {
    userCredential = await createUserWithEmailAndPassword(auth, email, password);
  } else {
    throw new Error("You are already signed in to an account.");
  }

  if (cleanText(fullName)) {
    await updateProfile(userCredential.user, { displayName: cleanText(fullName) });
  }

  return userCredential.user;
}

// sign in with the chosen session length from the Keep me signed in checkbox
export async function signInWithEmail(email, password, keepSignedIn) {
  const { auth, db } = getServices();
  const currentUser = auth.currentUser || await waitForInitialAuth(auth);

  // Read guest reports before signing in, while the guest still has permission to access them.
  const guestReports = await getGuestReports(db, currentUser);

  // Local persistence survives closing the browser; session persistence does not.
  const persistence = keepSignedIn ? browserLocalPersistence : browserSessionPersistence;
  await setPersistence(auth, persistence);
  const userCredential = await signInWithEmailAndPassword(auth, email, password);

  // Copy any guest reports into the existing account after the user ID changes.
  await copyGuestReports(db, userCredential.user.uid, guestReports);
  return userCredential.user;
}

// sign out of the account (used by Log out in the menu)
export async function signOutUser() {
  const { auth } = getServices();
  await signOut(auth);
}

// ask the account service to email a secure password-reset link
export async function resetPassword(email) {
  const { auth } = getServices();
  await sendPasswordResetEmail(auth, email);
}

// tidy text before it is saved, and turn an optional map value into a real number
function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function optionalNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// keep every report inside the collection belonging to the current user ID
function reportPath(db, userId) {
  return collection(db, "users", userId, "reports");
}

// collect reports that belong to the temporary guest account before it is replaced
async function getGuestReports(db, user) {
  if (!user || !user.isAnonymous) return [];

  const snapshot = await getDocs(reportPath(db, user.uid));
  return snapshot.docs.map(function (reportDocument) {
    return {
      id: reportDocument.id,
      data: reportDocument.data()
    };
  });
}

// preserve each report ID while copying guest reports into the signed-in account
async function copyGuestReports(db, userId, guestReports) {
  for (const report of guestReports) {
    const accountReport = doc(db, "users", userId, "reports", report.id);
    const existingReport = await getDoc(accountReport);

    // Avoid trying to overwrite a report if it was already copied previously.
    if (!existingReport.exists()) {
      await setDoc(accountReport, report.data);
    }
  }
}

// build a finished report from the form draft and save it for the current user
export async function saveReport(draft) {
  const { db } = getServices();
  const user = await getUser();
  const newReport = doc(reportPath(db, user.uid));
  const referenceNumber = "FX-" + newReport.id.slice(0, 6).toUpperCase();

  const report = {
    referenceNumber: referenceNumber,
    issueType: cleanText(draft.issueType),
    address: cleanText(draft.address),
    landmark: cleanText(draft.landmark),
    description: cleanText(draft.description),
    latitude: optionalNumber(draft.latitude),
    longitude: optionalNumber(draft.longitude),
    contactName: cleanText(draft.contactName),
    contactEmail: cleanText(draft.contactEmail),
    contactPhone: cleanText(draft.contactPhone),
    wantsUpdates: Boolean(draft.wantsUpdates),
    status: "Received",
    latestMessage: "Report has been received.",
    createdAt: serverTimestamp(),
    statusHistory: [
      {
        status: "Received by Council",
        at: Timestamp.now()
      }
    ]
  };

  if (!report.issueType || !report.address || !report.description) {
    throw new Error("The report is missing its issue, address, or description. Please return to the earlier steps.");
  }

  await setDoc(newReport, report);

  return {
    id: newReport.id,
    ...report,
    createdAt: new Date().toISOString()
  };
}

// load all reports for the current user, with the newest report first
export async function getMyReports() {
  const { db } = getServices();
  const user = await getUser();
  const reportsQuery = query(reportPath(db, user.uid), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(reportsQuery);

  return snapshot.docs.map(function (reportDocument) {
    return { id: reportDocument.id, ...reportDocument.data() };
  });
}

// load one report only when its ID is valid and it belongs to the current user
export async function getMyReport(reportId) {
  if (!/^[A-Za-z0-9]{20}$/.test(reportId || "")) return null;

  const { db } = getServices();
  const user = await getUser();
  const snapshot = await getDoc(doc(db, "users", user.uid, "reports", reportId));

  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() };
}

const draftStore = window.fixit;

// keep the issue and location values when the form moves between pages
function saveQueryValues() {
  const values = new URLSearchParams(window.location.search);
  ["issue", "address", "landmark", "lat", "lng"].forEach(function (field) {
    if (values.has(field)) draftStore.save(field, values.get(field));
  });
}

// restore a saved answer without failing on pages that do not have that field
function setFieldValue(id, value) {
  const field = document.getElementById(id);
  if (field && value !== undefined && value !== null) field.value = value;
}

// choose the specific issue name when someone picked Other community issue
function issueName(draft) {
  if (draft.issue !== "Other community issue") return draft.issue || "";
  if (draft.otherType === "Something else") return draft.detail || draft.otherType;
  return draft.otherType || draft.issue;
}

// restore and save the description on the Details step
function setupDetailsPage() {
  const form = document.getElementById("detailsForm");
  if (!form) return;

  saveQueryValues();
  const description = document.getElementById("reportDescription");
  setFieldValue("reportDescription", draftStore.get("description"));

  description.addEventListener("input", function () {
    draftStore.save("description", description.value);
  });

  form.addEventListener("submit", function () {
    draftStore.save("description", description.value.trim());
  });
}

// restore and save the optional contact answers on the Contact step
function setupContactPage() {
  const form = document.getElementById("contactForm");
  if (!form) return;

  const name = document.getElementById("contactName");
  const email = document.getElementById("contactEmail");
  const phone = document.getElementById("contactPhone");
  const updates = form.elements.updates;

  setFieldValue("contactName", draftStore.get("name"));
  setFieldValue("contactEmail", draftStore.get("email"));
  setFieldValue("contactPhone", draftStore.get("phone"));
  updates.checked = draftStore.get("updates") === true || draftStore.get("updates") === "true";

  form.addEventListener("submit", function () {
    draftStore.save("name", name.value.trim());
    draftStore.save("email", email.value.trim());
    draftStore.save("phone", phone.value.trim());
    draftStore.save("updates", updates.checked);
  });
}

// fill the review page, then save the confirmed report when Send report is pressed
function setupReviewPage() {
  const form = document.getElementById("reviewForm");
  if (!form) return;

  const draft = draftStore.all();
  const contact = [draft.name, draft.email, draft.phone].filter(Boolean);
  document.getElementById("reviewIssue").textContent = issueName(draft) || "Not provided";
  document.getElementById("reviewLocation").textContent = draft.address || "Not provided";
  document.getElementById("reviewDetails").textContent = draft.description || "Not provided";
  document.getElementById("reviewContact").textContent = contact.length ? contact.join(" · ") : "Anonymous report";

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const button = document.querySelector('[form="reviewForm"]');
    const errorAlert = document.getElementById("submitError");
    errorAlert.hidden = true;
    button.disabled = true;
    button.textContent = "Sending…";

    try {
      const currentDraft = draftStore.all();
      const report = await saveReport({
        issueType: issueName(currentDraft),
        address: currentDraft.address,
        landmark: currentDraft.landmark,
        description: currentDraft.description,
        latitude: currentDraft.lat,
        longitude: currentDraft.lng,
        contactName: currentDraft.name,
        contactEmail: currentDraft.email,
        contactPhone: currentDraft.phone,
        wantsUpdates: currentDraft.updates
      });

      sessionStorage.setItem("fixit-last-report", JSON.stringify(report));
      sessionStorage.removeItem("fixit-report");
      window.location.href = "../Bradley Page 1/report-sent.html?id=" + encodeURIComponent(report.id);
    } catch (error) {
      console.error(error);
      const missingDetails = error.message && error.message.startsWith("The report is missing");
      errorAlert.querySelector(".alert__message").textContent = missingDetails
        ? error.message
        : "The report could not be sent. Your draft is still saved. Please try again.";
      errorAlert.hidden = false;
      errorAlert.scrollIntoView({ behavior: "smooth", block: "center" });
      button.disabled = false;
      button.textContent = "Send report";
    }
  });
}

// each setup function only runs on the page containing its matching form
setupDetailsPage();
setupContactPage();
setupReviewPage();
