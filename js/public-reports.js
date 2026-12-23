/*
  public-reports.js — reading the map of all reports, and "Me too"

  These are separate from people's own reports, and only hold the kind of problem,
  the spot, how far along it is and how many people have pressed Me too.
*/

import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore-lite.js";
import { getServices, getUser } from "./firebase.js";
import { distance } from "./streets.js";

const VOTES_KEY = "fixit-votes";
const MOST = 500;   // plenty for the map, and stops it loading everything ever sent

function toList(snapshot) {
  return snapshot.docs.map(function (report) {
    return { id: report.id, ...report.data() };
  });
}

// the newest reports for the map
export async function getPublicReports() {
  const { db } = getServices();
  return toList(await getDocs(query(collection(db, "publicReports"), orderBy("createdAt", "desc"), limit(MOST))));
}

// anything still open within so many metres of a spot, closest first
export async function getReportsNear(spot, metres) {
  const { db } = getServices();
  const reach = metres / 111320;   // metres into degrees north or south
  const strip = await getDocs(query(
    collection(db, "publicReports"),
    where("latitude", ">=", spot.lat - reach),
    where("latitude", "<=", spot.lat + reach),
    limit(MOST)
  ));

  return toList(strip)
    .map(function (report) {
      return { ...report, metres: distance(spot, { lat: report.latitude, lng: report.longitude }) };
    })
    .filter(function (report) { return report.metres <= metres && isOpen(report); })
    .sort(function (a, b) { return a.metres - b.metres; });
}

export function isOpen(report) {
  return report.status !== "Fixed" && report.status !== "Closed";
}

/* ---- Me too ----
   The database has the real vote. This list is only so a button can show
   straight away that it has been pressed on this device. */
function readVotes() {
  try {
    return JSON.parse(localStorage.getItem(VOTES_KEY)) || [];
  } catch (e) {
    return [];
  }
}

export function hasVoted(reportId) {
  return readVotes().includes(reportId);
}

function rememberVote(reportId, voted) {
  const others = readVotes().filter(function (id) { return id !== reportId; });
  try {
    localStorage.setItem(VOTES_KEY, JSON.stringify(voted ? others.concat(reportId) : others));
  } catch (e) {}
}

// add or take back a vote. The vote and the count change together, so the count is
// always right. Returns the new count
export async function setVote(reportId, wanted) {
  const { db } = getServices();
  const user = await getUser();
  const report = doc(db, "publicReports", reportId);
  const vote = doc(report, "votes", user.uid);

  const votes = await runTransaction(db, async function (transaction) {
    const reportNow = await transaction.get(report);
    const voteNow = await transaction.get(vote);
    const count = reportNow.data().votes;
    // already how they want it, for example pressed on another phone
    if (voteNow.exists() === wanted) return count;

    if (wanted) transaction.set(vote, { at: serverTimestamp() });
    else transaction.delete(vote);
    transaction.update(report, { votes: increment(wanted ? 1 : -1) });
    return count + (wanted ? 1 : -1);
  });

  rememberVote(reportId, wanted);
  return votes;
}

// a Me too button that looks after itself, for the map and the location step
export function voteButton(report) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "me-too";

  let votes = report.votes;
  function show() {
    const voted = hasVoted(report.id);
    button.setAttribute("aria-pressed", voted);
    button.textContent = "Me too" + (votes ? " · " + votes : "");
    // starts with the words on the button, so asking for it by voice works
    button.setAttribute("aria-label", "Me too, " + votes + (votes === 1 ? " person has" : " people have") + " this problem as well");
  }
  show();

  // js interaction
  button.addEventListener("click", async function () {
    button.disabled = true;
    try {
      votes = await setVote(report.id, !hasVoted(report.id));
      report.votes = votes;
      show();
    } catch (error) {
      console.error(error);
      button.textContent = "Try again";
      button.removeAttribute("aria-label");
    }
    button.disabled = false;
    button.focus({ preventScroll: true });
  });
  return button;
}
