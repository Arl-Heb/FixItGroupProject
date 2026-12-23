import { initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInAnonymously,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
  Bytes,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore-lite.js";
// The lite version only reads and saves, which is all FixIt does. It is about a
// fifth of the size, and a save fails straight away with no signal instead of
// waiting forever.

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
export function getServices() {
  if (!services) {
    const app = initializeApp(firebaseConfig);
    services = {
      // the same storage getAuth() uses, without the pop-up sign-in code it
      // loads from Google on every phone. signInWithGoogle adds it when it is needed
      auth: initializeAuth(app, {
        persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence]
      }),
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

// the current account or guest, or null if this browser has neither
export async function getExistingUser() {
  const { auth } = getServices();
  return auth.currentUser || await waitForInitialAuth(auth);
}

// use the current account, or quietly make a guest account if there is not one yet
export async function getUser() {
  const { auth } = getServices();
  const existingUser = await getExistingUser();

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
  let userCredential;
  try {
    userCredential = await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    // A guest is still a guest after a wrong password. Put them back in permanent
    // storage, or closing the browser would lose the reports they already sent.
    await setPersistence(auth, browserLocalPersistence);
    throw error;
  }

  // Copy any guest reports into the existing account after the user ID changes.
  // The person is signed in by now, so a report that will not copy is handed back
  // to the page instead of making the whole log in look like it failed.
  const missedReports = await copyGuestReports(db, userCredential.user.uid, guestReports);
  return { user: userCredential.user, missedReports: missedReports };
}

// open Google's own window to sign in. Whoever calls this has to do it straight
// from a click, or the browser blocks the window
export async function signInWithGoogle(keepSignedIn) {
  const { auth, db } = getServices();
  const currentUser = await getExistingUser();
  const google = new GoogleAuthProvider();
  // always ask which account, in case the computer is shared
  google.setCustomParameters({ prompt: "select_account" });

  let userCredential;
  let missedReports = [];
  if (currentUser && currentUser.isAnonymous) {
    try {
      // the guest keeps the same user ID, so their reports stay with them
      userCredential = await linkWithPopup(currentUser, google, browserPopupRedirectResolver);
    } catch (error) {
      // they have used this Google account here before, so go into that account and
      // bring the guest reports along
      const known = ["auth/credential-already-in-use", "auth/email-already-in-use"].includes(error.code)
        ? GoogleAuthProvider.credentialFromError(error) : null;
      if (!known) throw error;
      const guestReports = await getGuestReports(db, currentUser);
      userCredential = await signInWithCredential(auth, known);
      missedReports = await copyGuestReports(db, userCredential.user.uid, guestReports);
    }
  } else {
    userCredential = await signInWithPopup(auth, google, browserPopupRedirectResolver);
  }

  // after, not before, because waiting here first would get the window blocked
  await setPersistence(auth, keepSignedIn ? browserLocalPersistence : browserSessionPersistence);

  const user = userCredential.user;
  const email = user.email || (user.providerData[0] && user.providerData[0].email) || "";
  return { user: user, email: email, missedReports: missedReports };
}

// sign out of the account (used by Log out in the menu)
export async function signOutUser() {
  const { auth } = getServices();
  await signOut(auth);
}

// ask the account service to email a secure password-reset link
export async function resetPassword(email) {
  const { auth } = getServices();
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    // security feature
    // do not give away which emails have an account
    if (error.code !== "auth/user-not-found") throw error;
  }
}

// security feature
// the longest answer we save for each field. firestore.rules has the same numbers
const LIMITS = {
  issueType: 80,
  address: 200,
  landmark: 200,
  description: 500,
  contactName: 100,
  contactEmail: 254,
  contactPhone: 30
};

// tidy text before it is saved, and turn an optional map value into a real number
function cleanText(value, limit) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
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

// one photo for each report, kept on its own so lists of reports stay quick to load
function photoPath(db, userId, reportId) {
  return doc(db, "users", userId, "reports", reportId, "photos", "main");
}

// collect reports that belong to the temporary guest account before it is replaced
async function getGuestReports(db, user) {
  if (!user || !user.isAnonymous) return [];

  const snapshot = await getDocs(reportPath(db, user.uid));
  return Promise.all(snapshot.docs.map(async function (reportDocument) {
    // the photo is kept beside the report, so it has to be fetched too
    let photo = null;
    try {
      const photoDocument = await getDoc(photoPath(db, user.uid, reportDocument.id));
      if (photoDocument.exists()) photo = photoDocument.data();
    } catch (error) {
      if (error.code !== "permission-denied") console.error(error);
    }

    return {
      id: reportDocument.id,
      data: reportDocument.data(),
      photo: photo
    };
  }));
}

// preserve each report ID while copying guest reports into the signed-in account
async function copyGuestReport(db, userId, report) {
  const accountReport = doc(db, "users", userId, "reports", report.id);
  const existingReport = await getDoc(accountReport);

  // Avoid trying to overwrite a report if it was already copied previously.
  if (!existingReport.exists()) {
    await setDoc(accountReport, report.data);
    if (report.photo) await setDoc(photoPath(db, userId, report.id), report.photo);
  }
}

// copy them all at once, try any that fail a second time, and return the
// reference numbers of the ones that still did not make it
async function copyGuestReports(db, userId, guestReports) {
  const results = await Promise.all(guestReports.map(async function (report) {
    try {
      await copyGuestReport(db, userId, report);
    } catch (firstError) {
      try {
        await copyGuestReport(db, userId, report);
      } catch (error) {
        console.error(error);
        return report.data.referenceNumber;
      }
    }
    return null;
  }));

  return results.filter(Boolean);
}

// build a finished report from the form draft and save it for the current user
export async function saveReport(draft) {
  const report = {
    issueType: cleanText(draft.issueType, LIMITS.issueType),
    address: cleanText(draft.address, LIMITS.address),
    landmark: cleanText(draft.landmark, LIMITS.landmark),
    description: cleanText(draft.description, LIMITS.description),
    latitude: optionalNumber(draft.latitude),
    longitude: optionalNumber(draft.longitude),
    contactName: cleanText(draft.contactName, LIMITS.contactName),
    contactEmail: cleanText(draft.contactEmail, LIMITS.contactEmail),
    contactPhone: cleanText(draft.contactPhone, LIMITS.contactPhone),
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

  // checked first, so an unfinished report does not leave an unused guest account behind
  const { db } = getServices();
  const user = await getUser();
  const newReport = doc(reportPath(db, user.uid));
  report.referenceNumber = "FX-" + newReport.id.slice(0, 6).toUpperCase();

  await setDoc(newReport, report);

  return {
    id: newReport.id,
    ...report,
    createdAt: new Date().toISOString()
  };
}

// The photo and the map need the rules in firestore.rules. Until those are
// published in the Firebase console the database refuses both, so the pages ask
// here first instead of promising something that will not work
export async function extrasAreOn() {
  const { db } = getServices();
  try {
    await getDocs(query(collection(db, "publicReports"), limit(1)));
    return true;
  } catch (error) {
    // no signal is not the same as switched off
    return error.code !== "permission-denied";
  }
}

// save the photo that goes with a report. It arrives as a data: link from
// js/photos.js, already made smaller
export async function savePhoto(reportId, photo) {
  const { db } = getServices();
  const user = await getUser();
  await setDoc(photoPath(db, user.uid, reportId), {
    image: Bytes.fromBase64String(photo.split(",")[1])
  });
}

// turn a saved photo back into something an <img> can show
export function photoLink(photoDocument) {
  return photoDocument.exists()
    ? "data:image/jpeg;base64," + photoDocument.data().image.toBase64()
    : "";
}

// the photo sent with one of the current user's own reports, or "" if there isn't one
export async function getMyPhoto(reportId) {
  const { db } = getServices();
  const user = await getExistingUser();
  if (!user) return "";
  try {
    return photoLink(await getDoc(photoPath(db, user.uid, reportId)));
  } catch (error) {
    if (error.code === "permission-denied") return "";   // photos are not switched on
    throw error;
  }
}

// security feature
// the only kinds of problem that show on the map. Anything someone typed in
// themselves goes on as "Other community issue"
const PUBLIC_ISSUES = [
  "Graffiti", "Pothole or road damage", "Broken streetlight", "Rubbish or illegal dumping",
  "Overflowing bin", "Damaged playground", "Blocked drain", "Fallen tree", "Abandoned trolley"
];

// what everyone can see about a report. Nothing about the person who sent it
export function publicReport(report) {
  return {
    issueType: PUBLIC_ISSUES.includes(report.issueType) ? report.issueType : "Other community issue",
    latitude: report.latitude,
    longitude: report.longitude,
    status: report.status,
    votes: 0
  };
}

// put a report on the map of all reports. One without a pin has nowhere to go
async function publishReport(report) {
  if (report.latitude === null || report.longitude === null) return;
  const { db } = getServices();
  await setDoc(doc(db, "publicReports", report.id), { ...publicReport(report), createdAt: serverTimestamp() });
}

// load all reports for the current user, with the newest report first
export async function getMyReports() {
  const { db } = getServices();
  const user = await getExistingUser();
  if (!user) return [];   // nothing sent from this browser yet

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
  const user = await getExistingUser();
  if (!user) return null;

  const snapshot = await getDoc(doc(db, "users", user.uid, "reports", reportId));

  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() };
}

const draftStore = window.fixit;

// choose the specific issue name when someone picked Other community issue
function issueName(draft) {
  if (draft.issue !== "Other community issue") return draft.issue || "";
  if (draft.otherType === "Something else") return draft.detail || draft.otherType;
  return draft.otherType || draft.issue;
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

  const photo = draftStore.photo();
  if (photo) {
    document.getElementById("reviewPhoto").src = photo;
    document.getElementById("reviewPhoto").hidden = false;
  }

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

      // the report is in by now. The photo gets a second try, and if it still will
      // not go the next page says so
      const photo = draftStore.photo();
      const published = publishReport(report).catch(console.error);
      let photoMissed = false;
      if (photo) {
        await savePhoto(report.id, photo)
          .catch(function () { return savePhoto(report.id, photo); })
          .catch(function (error) {
            console.error(error);
            photoMissed = true;
          });
      }
      await published;
      draftStore.markSeen(report.id, report.statusHistory.length);

      // the report is saved by now, so blocked storage must not look like a failed send
      try {
        // security feature
        // only what the next page shows, so contact details are not left in the browser
        sessionStorage.setItem("fixit-last-report", JSON.stringify({
          id: report.id,
          referenceNumber: report.referenceNumber,
          issueType: report.issueType,
          address: report.address,
          createdAt: report.createdAt,
          photoMissed: photoMissed
        }));
        sessionStorage.removeItem("fixit-report");
      } catch (storageError) {}
      draftStore.savePhoto("");

      // replace, so Back does not return to an emptied review page
      window.location.replace("../Bradley Page 1/report-sent.html?id=" + encodeURIComponent(report.id));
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

// only runs on the page containing the matching form. The Details and Contact
// steps save their own answers, in report-details.js and report-contact.js
setupReviewPage();
