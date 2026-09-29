import { initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously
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

function waitForInitialAuth(auth) {
  return new Promise(function (resolve, reject) {
    let stopListening = function () {};
    stopListening = onAuthStateChanged(auth, function (user) {
      stopListening();
      resolve(user);
    }, reject);
  });
}

async function getUser() {
  const { auth } = getServices();
  const existingUser = auth.currentUser || await waitForInitialAuth(auth);

  if (existingUser) return existingUser;

  const credential = await signInAnonymously(auth);
  return credential.user;
}

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function optionalNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function reportPath(db, userId) {
  return collection(db, "users", userId, "reports");
}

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

export async function getMyReports() {
  const { db } = getServices();
  const user = await getUser();
  const reportsQuery = query(reportPath(db, user.uid), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(reportsQuery);

  return snapshot.docs.map(function (reportDocument) {
    return { id: reportDocument.id, ...reportDocument.data() };
  });
}

export async function getMyReport(reportId) {
  if (!/^[A-Za-z0-9]{20}$/.test(reportId || "")) return null;

  const { db } = getServices();
  const user = await getUser();
  const snapshot = await getDoc(doc(db, "users", user.uid, "reports", reportId));

  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() };
}

const draftStore = window.fixit;

function saveQueryValues() {
  const values = new URLSearchParams(window.location.search);
  ["issue", "address", "landmark", "lat", "lng"].forEach(function (field) {
    if (values.has(field)) draftStore.save(field, values.get(field));
  });
}

function setFieldValue(id, value) {
  const field = document.getElementById(id);
  if (field && value !== undefined && value !== null) field.value = value;
}

function issueName(draft) {
  if (draft.issue !== "Other community issue") return draft.issue || "";
  if (draft.otherType === "Something else") return draft.detail || draft.otherType;
  return draft.otherType || draft.issue;
}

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
      errorAlert.querySelector(".alert__message").textContent = error.message || "The report could not be sent. Please try again.";
      errorAlert.hidden = false;
      errorAlert.scrollIntoView({ behavior: "smooth", block: "center" });
      button.disabled = false;
      button.textContent = "Send report";
    }
  });
}

setupDetailsPage();
setupContactPage();
setupReviewPage();
