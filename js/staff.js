/*
  staff.js — what the Council staff page can do

  Everything here is refused by the database unless the person signed in is in the
  staff list (see firestore.rules), so nobody gets in just by finding the page.
*/

import {
  arrayUnion,
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  Timestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore-lite.js";
import { getExistingUser, getServices, photoLink, publicReport } from "./firebase.js";

// who is looking at the page: { signedIn, isStaff, userId }
export async function checkStaff() {
  const { db } = getServices();
  const user = await getExistingUser();
  if (!user || user.isAnonymous) return { signedIn: false, isStaff: false, userId: "" };

  try {
    const entry = await getDoc(doc(db, "staff", user.uid));
    return { signedIn: true, isStaff: entry.exists(), userId: user.uid };
  } catch (error) {
    // refused, because the rules for staff have not been published yet
    if (error.code === "permission-denied") return { signedIn: true, isStaff: false, userId: user.uid };
    throw error;
  }
}

// every report from everyone. A guest who logs in gets a copy of their reports in
// their account, so the same report can be there twice. It counts as one here, and
// both copies get changed together
export async function getAllReports() {
  const { db } = getServices();
  const [found, shared] = await Promise.all([
    getDocs(collectionGroup(db, "reports")),
    getDocs(collection(db, "publicReports"))
  ]);

  const votes = {};
  shared.docs.forEach(function (report) { votes[report.id] = report.data().votes; });

  const reports = {};
  found.docs.forEach(function (document) {
    // the very first reports were saved with fewer details
    const data = { statusHistory: [], status: "Received", issueType: "Council report", address: "", description: "",
      latitude: null, longitude: null, ...document.data() };
    const same = reports[document.id];
    if (!same) {
      reports[document.id] = { id: document.id, ...data, votes: votes[document.id] || 0, paths: [document.ref.path] };
    } else {
      const paths = same.paths.concat(document.ref.path);
      // show whichever copy has heard the latest
      if (data.statusHistory.length > same.statusHistory.length) Object.assign(same, data);
      same.paths = paths;
    }
  });
  return Object.values(reports);
}

// the photo sent with a report, only fetched when a report is opened
export async function getReportPhoto(report) {
  const { db } = getServices();
  for (const path of report.paths) {
    const link = photoLink(await getDoc(doc(db, path, "photos", "main")));
    if (link) return link;
  }
  return "";
}

// save a new status, team or message. Returns the report as it is now
export async function updateReport(report, { status, team, message }) {
  const { db } = getServices();
  const copies = report.paths.map(function (path) { return doc(db, path); });
  const shared = doc(db, "publicReports", report.id);
  const statusChanged = status !== report.status;

  const changes = { status: status, assignedTo: team };
  if (message) changes.latestMessage = message;

  // the person who sent it only hears about something they would want to know.
  // Changing the team on its own is just for staff
  let line = null;
  if (statusChanged) line = status === "Received" ? "Reopened" : status;
  else if (message) line = "Reply from the Council";
  const entry = line && { status: line, at: Timestamp.now() };
  if (entry) changes.statusHistory = arrayUnion(entry);

  await runTransaction(db, async function (transaction) {
    const now = await Promise.all(copies.map(function (copy) { return transaction.get(copy); }));
    const sharedNow = await transaction.get(shared);

    // someone else got there first, so do not undo what they did
    const newest = Math.max(...now.map(function (copy) { return (copy.data().statusHistory || []).length; }));
    if (newest !== report.statusHistory.length) {
      const error = new Error("This report has changed since it was opened");
      error.code = "changed";
      throw error;
    }

    copies.forEach(function (copy) { transaction.update(copy, changes); });
    if (sharedNow.exists()) {
      if (sharedNow.data().status !== status) transaction.update(shared, { status: status });
    } else if (report.latitude !== null && report.longitude !== null) {
      // sent before there was a map, or it did not make it on at the time
      transaction.set(shared, { ...publicReport({ ...report, status: status }), createdAt: report.createdAt });
    }
  });

  return {
    ...report,
    status: status,
    assignedTo: team,
    latestMessage: message || report.latestMessage,
    statusHistory: entry ? report.statusHistory.concat(entry) : report.statusHistory
  };
}
