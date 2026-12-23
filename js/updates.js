/*
  updates.js — tells people when the Council has changed one of their reports

  It checks while a FixIt page is open: first every minute, then every five. News
  shows as a banner on the page, a number in the menu, and an "Updated" badge on
  the report. If they have turned alerts on, it also shows as a phone or computer
  notification while FixIt is open in the background.
*/

import { getMyReports } from "./firebase.js";

const MINUTE = 60 * 1000;

function historyLength(report) {
  return Array.isArray(report.statusHistory) ? report.statusHistory.length : 0;
}

// the reports that have changed since this person last looked at them. One this
// device has never come across is only noted, or logging in on a new phone would
// call every old report news
export function whatsNew(reports) {
  const seen = fixit.seen();
  return reports.filter(function (report) {
    const count = historyLength(report);
    if (!seen[report.id]) {
      fixit.markSeen(report.id, count);
      return false;
    }
    return count > seen[report.id].seen;
  });
}

export function markSeen(report) {
  fixit.markSeen(report.id, historyLength(report));
}

// "Your Graffiti report is now in progress"
function sentence(report) {
  const history = report.statusHistory;
  const latest = history[history.length - 1].status;
  if (latest === "Reply from the Council") return "The Council replied to your report: " + report.issueType;
  return report.issueType + ": your report is now " + (report.status || "Received").toLowerCase();
}

function reportLink(report) {
  return "../Bradley Page 3/view-report.html?id=" + encodeURIComponent(report.id);
}

// the number beside My reports in the menu, and the dot on the menu button
export function showCount(count) {
  document.querySelectorAll('.menu__link[href$="my-reports.html"]').forEach(function (link) {
    let badge = link.querySelector(".menu__count");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "menu__count";
      link.append(badge);
    }
    badge.hidden = !count;
    badge.textContent = count + " new";
  });
  document.querySelectorAll("[data-menu-open]").forEach(function (button) {
    button.classList.toggle("has-news", count > 0);
    button.setAttribute("aria-label", count ? "Menu, " + count + " new" : "Menu");
  });
}

function showBanner(reports) {
  const old = document.querySelector(".news");
  if (old) old.remove();

  const banner = document.createElement("div");
  banner.className = "news";
  banner.setAttribute("role", "status");

  const text = document.createElement("p");
  text.textContent = reports.length === 1 ? sentence(reports[0]) + "." : reports.length + " of your reports have news.";
  const link = document.createElement("a");
  link.href = reports.length === 1 ? reportLink(reports[0]) : "../Bradley Page 2/my-reports.html";
  link.textContent = "View";
  const close = document.createElement("button");
  close.type = "button";
  close.setAttribute("aria-label", "Dismiss");
  close.textContent = "×";
  // js interaction
  close.addEventListener("click", function () { banner.remove(); });

  // in the page first and filled in after, so screen readers notice the change
  document.body.append(banner);
  banner.append(text, link, close);
}

/* ---- phone and computer notifications ---- */

const helper = new URL("../sw.js", import.meta.url).pathname;

export function alertsState() {
  // iPhones only allow them once a site is on the home screen
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "unavailable";
  return Notification.permission;   // default, granted or denied
}

// security feature
// only ever asked for when someone presses the button
export async function turnOnAlerts() {
  const answer = await Notification.requestPermission();
  if (answer === "granted") await navigator.serviceWorker.register(helper);
  return answer;
}

async function showAlert(report) {
  const worker = await navigator.serviceWorker.register(helper);
  await navigator.serviceWorker.ready;
  await worker.showNotification("FixIt", {
    body: sentence(report),
    tag: report.id,   // a newer one replaces an older one about the same report
    data: { url: new URL(reportLink(report), window.location.href).href }
  });
}

/* ---- checking ---- */

// show what has changed, but only mention each change once
function tell(reports) {
  const news = whatsNew(reports);
  showCount(news.length);

  const seen = fixit.seen();
  const untold = news.filter(function (report) { return historyLength(report) > seen[report.id].told; });
  if (!untold.length) return;

  untold.forEach(function (report) { fixit.markTold(report.id, historyLength(report)); });
  if (document.hidden && alertsState() === "granted") {
    untold.forEach(function (report) { showAlert(report).catch(console.error); });
  }
  showBanner(untold);
}

// keep checking while the page is open. onReports gets every fresh list, so a page
// showing reports can redraw them
export function watchReports(options) {
  const checkNow = options && options.checkNow;
  const onReports = options && options.onReports;
  let last = checkNow ? 0 : Date.now();
  let checks = 0;
  let busy = false;

  async function check() {
    if (busy) return;
    // a tab nobody is looking at only needs checking if it can send an alert
    if (document.hidden && alertsState() !== "granted") return;
    if (Date.now() - last < (checks < 10 ? MINUTE : 5 * MINUTE) - 1000) return;

    busy = true;
    last = Date.now();
    checks++;
    try {
      const reports = await getMyReports();
      if (onReports) onReports(reports);
      tell(reports);
    } catch (error) {
      // no signal. It tries again next time
    }
    busy = false;
  }

  if (checkNow) check();
  window.setInterval(check, MINUTE);
  document.addEventListener("visibilitychange", check);
}
