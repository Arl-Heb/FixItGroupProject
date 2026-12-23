/*
  shared.js — the parts every FixIt page has in common

  It builds the header and the slide-out menu for you, so your page file only
  has to hold your own content. Styles for both live in css/base.css.

  To use it on a page, you only need these two lines:
      <header class="site-header" data-header></header>
      <script src="../js/shared.js"></script>

  Put data-header="guest" instead if you do not want a back arrow on that page.
*/

(function () {

  // security feature
  /* ---- carrying the report between steps ----
     One place for the answers people type, so every page in the flow saves and
     reads them the same way instead of inventing its own key names. It goes in
     sessionStorage, which clears itself when the tab closes.
     Saving can be blocked in private browsing, so nothing below is allowed to
     throw and take the page down with it.

         fixit.save("address", "12 Main Street")
         fixit.get("address")    - the saved answer, or "" if there isn't one
         fixit.all()             - every answer so far, as one object
         fixit.clear()           - forget all of them                          */
  const REPORT_KEY = "fixit-report";

  function readReport() {
    try {
      return JSON.parse(sessionStorage.getItem(REPORT_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  // what report-sent.html shows after sending. Kept separately from the answers
  const SENT_KEY = "fixit-last-report";

  // the chosen photo. Also on its own, so typing does not save it again every time
  const PHOTO_KEY = "fixit-photo";

  // how far along each report was the last time it was looked at on this device
  const SEEN_KEY = "fixit-seen";

  window.fixit = {
    save: function (field, value) {
      const report = readReport();
      report[field] = value;
      try {
        sessionStorage.setItem(REPORT_KEY, JSON.stringify(report));
      } catch (e) {}
    },
    get: function (field) {
      const value = readReport()[field];
      return value === undefined || value === null ? "" : value;
    },
    all: readReport,
    // forgets every answer and the last report sent (used by Log out)
    clear: function () {
      try {
        sessionStorage.removeItem(REPORT_KEY);
        sessionStorage.removeItem(SENT_KEY);
        sessionStorage.removeItem(PHOTO_KEY);
        localStorage.removeItem(SEEN_KEY);
        localStorage.removeItem("fixit-votes");   // js/public-reports.js
      } catch (e) {}
    },

    // the photo to send, as a data: link. "" means there isn't one
    photo: function () {
      try {
        return sessionStorage.getItem(PHOTO_KEY) || "";
      } catch (e) {
        return "";
      }
    },
    // says whether it worked, because a photo can be too big for the space left
    savePhoto: function (photo) {
      try {
        if (photo) sessionStorage.setItem(PHOTO_KEY, photo);
        else sessionStorage.removeItem(PHOTO_KEY);
        return true;
      } catch (e) {
        return false;
      }
    },

    /* ---- spotting updates ----
       Every change the Council makes adds a line to a report's history. So this
       only has to remember how many lines there were, nothing about the report.
           fixit.seen()              - { reportId: { seen: 1, told: 1 } }
           fixit.markSeen(id, 2)     - they have looked at it
           fixit.markTold(id, 2)     - they have had a message about it          */
    seen: function () {
      try {
        return JSON.parse(localStorage.getItem(SEEN_KEY)) || {};
      } catch (e) {
        return {};
      }
    },
    markSeen: function (id, count) {
      saveSeen(id, { seen: count, told: count });
    },
    markTold: function (id, count) {
      const before = fixit.seen()[id] || { seen: count };
      saveSeen(id, { seen: before.seen, told: count });
    }
  };

  function saveSeen(id, entry) {
    const all = fixit.seen();
    all[id] = entry;
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  // security feature
  /* ---- who is signed in ----
     Remembers the signed in email so the menu can show Log out.
     "Keep me signed in" saves it in localStorage (stays after the browser
     closes), otherwise sessionStorage (cleared when the tab closes).
     The real account is handled by Firebase (js/firebase.js), this is just
     so the menu knows which links to show.

         fixit.signIn("jane@example.com", true)
         fixit.account()   - the signed in email, or "" if nobody is
         fixit.signOut()                                                   */
  const ACCOUNT_KEY = "fixit-account";

  fixit.signIn = function (email, keep) {
    fixit.signOut();   // so an older email saved on this device is never shown instead
    try {
      (keep ? localStorage : sessionStorage).setItem(ACCOUNT_KEY, email);
    } catch (e) {}
  };

  fixit.account = function () {
    try {
      return localStorage.getItem(ACCOUNT_KEY) || sessionStorage.getItem(ACCOUNT_KEY) || "";
    } catch (e) {
      return "";
    }
  };

  fixit.signOut = function () {
    try {
      localStorage.removeItem(ACCOUNT_KEY);
      sessionStorage.removeItem(ACCOUNT_KEY);
    } catch (e) {}
  };

  /* ============================================================
     1. THE HEADER  (back arrow, logo, hamburger)
     ============================================================ */

  const ICON_BACK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>';

  const ICON_MENU =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line>' +
    '<line x1="3" y1="18" x2="21" y2="18"></line></svg>';

  const ICON_CLOSE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  const header = document.querySelector("[data-header]");

  if (header) {
    // "guest" leaves the back arrow off, anything else gets one
    const backButton = header.dataset.header === "guest" ? "" :
      '<button type="button" class="site-header__icon-btn" data-back aria-label="Back">' + ICON_BACK + '</button>';

    header.innerHTML =
      '<div class="site-header__left">' +
        backButton +
        // the logo goes back to Welcome, like most sites (agreed with the team)
        '<a href="../Arleia Page 1/index.html" class="site-header__home" aria-label="FixIt home">' +
          '<img src="../assets/logo/fixit-logo-white.svg" alt="" class="site-header__logo">' +
        '</a>' +
      '</div>' +
      '<button type="button" class="site-header__icon-btn" data-menu-open aria-haspopup="dialog" aria-label="Menu">' +
        ICON_MENU +
      '</button>';
  }

  /* ============================================================
     2. THE MENU  (built here so pages do not have to carry it)
     ============================================================ */

  // the help questions that open inside the menu
  const HELP = [
    ["What happens after I report?",
     "It goes to the Council with the location and details you added. You can follow it under My reports."],
    ["How long does it take?",
     "Safety hazards get looked at first. Things like graffiti or a full bin usually take a bit longer."],
    ["Do I need an account?",
     "No. You can report as a guest. An account just lets you keep track of what you have sent."],
    ["What if it is urgent?",
     "Call 111 if anyone is in danger. For urgent Council hazards like flooding or a fallen tree, use the Council 24 hour line."]
  ];

  const ICON_CHEVRON =
    '<svg class="faq__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';

  let helpHtml = "";
  HELP.forEach(function (item) {
    helpHtml +=
      '<div class="faq__item">' +
        '<button type="button" class="faq__q" aria-expanded="false">' + item[0] + ICON_CHEVRON + '</button>' +
        '<div class="faq__a"><div class="faq__a-inner"><p>' + item[1] + '</p></div></div>' +
      '</div>';
  });

  // the social links at the bottom of the menu. Outline icons in the same style
  // as the rest of the site, drawn in code so there are no image files to load
  const SOCIAL = [
    ["FixIt on Instagram", "#",
     '<rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><line x1="17" y1="7" x2="17.01" y2="7"></line>'],
    ["FixIt on LinkedIn", "#",
     '<rect x="3" y="3" width="18" height="18" rx="4"></rect><line x1="8" y1="10.5" x2="8" y2="16.5"></line><line x1="8" y1="7.5" x2="8" y2="7.51"></line><path d="M12 16.5v-6M12 13a2.5 2.5 0 0 1 5 0v3.5"></path>'],
    ["FixIt on Facebook", "#",
     '<rect x="3" y="3" width="18" height="18" rx="4"></rect><path d="M15.5 7.5H14a2 2 0 0 0-2 2V21M9.5 12.5h5"></path>'],
    ["FixIt on X", "#",
     '<rect x="3" y="3" width="18" height="18" rx="4"></rect><path d="M7.5 7h2.5l6.5 10H14z"></path><line x1="16.5" y1="7" x2="7.5" y2="17"></line>'],
    ["Auckland Council website", "https://www.aucklandcouncil.govt.nz",
     '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"></path><path d="M9 12l2 2 4-4"></path>']
  ];

  // the Account part of the menu changes depending on whether someone is signed in
  const signedInAs = fixit.account();
  const accountHtml = signedInAs
    ? '<p class="menu__account">Signed in as <span class="menu__account-email"></span></p>' +
      '<ul class="menu__list">' +
        '<li><button type="button" class="menu__link menu__link--button" data-log-out>Log out</button></li>' +
      '</ul>'
    : '<ul class="menu__list">' +
        '<li><a class="menu__link" href="../Arleia Page 5/login.html">Log in</a></li>' +
        '<li><a class="menu__link" href="../Bradley Page 4/create-account.html">Create an account</a></li>' +
      '</ul>';

  let socialHtml = '<ul class="menu__social">';
  SOCIAL.forEach(function (item) {
    // security feature
    const outside = item[1].indexOf("http") === 0 ? ' target="_blank" rel="noopener"' : "";
    socialHtml +=
      '<li><a class="menu__social-link" href="' + item[1] + '" aria-label="' + item[0] + '"' + outside + '>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        item[2] + '</svg></a></li>';
  });
  socialHtml += '</ul>';

  document.body.insertAdjacentHTML("beforeend",
    '<dialog class="menu" id="menu" aria-label="Menu">' +
      '<div class="menu__scrim" data-menu-close></div>' +
      '<div class="menu__panel">' +
        '<div class="menu__top">' +
          '<span class="menu__title">Menu</span>' +
          '<button type="button" class="menu__close" data-menu-close aria-label="Close menu">' + ICON_CLOSE + '</button>' +
        '</div>' +
        '<nav class="menu__body">' +
          '<ul class="menu__list">' +
            '<li><a class="menu__link" href="../Arleia Page 1/index.html">Home</a></li>' +
            '<li><a class="menu__link" href="../Arleia Page 3/report-issue.html">Report a problem</a></li>' +
            '<li><a class="menu__link" href="../Bradley Page 2/my-reports.html">My reports</a></li>' +
            '<li><a class="menu__link" href="../Arleia Page 6/reports-map.html">Map of reports</a></li>' +
          '</ul>' +
          '<p class="menu__heading">Account</p>' +
          accountHtml +
          '<p class="menu__heading">Help</p>' +
          helpHtml +
          '<p class="menu__foot">Your details are only used for the report you send. Its spot also shows on the map of reports. <a href="https://www.aucklandcouncil.govt.nz/en/plans-policies-bylaws-reports-projects/our-policies/customer-privacy-policy.html" target="_blank" rel="noopener">Privacy</a></p>' +
          socialHtml +
        '</nav>' +
      '</div>' +
    '</dialog>');

  /* ============================================================
     3. MAKING IT ALL WORK
     ============================================================ */

  // js interaction
  // the back arrow goes back a step, so it lands wherever you actually came from
  document.querySelectorAll("[data-back]").forEach(function (control) {
    control.addEventListener("click", function (event) {
      if (window.history.length > 1) {
        event.preventDefault();
        window.history.back();
        return;
      }
      // opened straight from the folder with no history, so head home instead
      if (control.tagName !== "A") {
        window.location.href = "../Arleia Page 1/index.html";
      }
    });
  });

  const menu = document.getElementById("menu");
  if (!menu) return;

  const panel = menu.querySelector(".menu__panel");

  // the same curve the CSS uses, so the swipe and the animation feel like one thing
  const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

  // people can turn animations off in their phone or computer settings
  const noMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clearDrag() {
    panel.style.transition = "";
    panel.style.transform = "";
  }

  // open the menu. The drawer is drawn off screen first, then the slide starts
  // two frames later, once the browser has caught up. Starting the slide the
  // moment the menu appears made it stutter on phones.
  // (The page behind is not locked with overflow: hidden either, because on
  // phones that re-lays out the whole page right as the slide starts.)
  function openMenu() {
    clearDrag();
    menu.classList.remove("is-open", "is-closing");
    menu.showModal();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        menu.classList.add("is-open");
      });
    });
  }

  // slide it shut first, then actually close it
  function closeMenu() {
    // let go of any swipe, so it slides out from wherever the finger left it
    clearDrag();

    if (noMotion) {
      menu.classList.remove("is-open");
      menu.close();
      return;
    }

    menu.classList.add("is-closing");
    menu.classList.remove("is-open");

    let done = false;
    function onEnd(event) {
      if (event.target === panel && event.propertyName === "transform") finish();
    }
    function finish() {
      if (done) return;
      done = true;
      panel.removeEventListener("transitionend", onEnd);
      menu.classList.remove("is-closing");
      menu.close();
    }
    panel.addEventListener("transitionend", onEnd);
    setTimeout(finish, 400);   // backup in case the browser skips the event
  }

  // js interaction
  document.querySelectorAll("[data-menu-open]").forEach(function (btn) {
    btn.addEventListener("click", openMenu);
  });

  // js interaction
  document.querySelectorAll("[data-menu-close]").forEach(function (btn) {
    btn.addEventListener("click", closeMenu);
  });

  // js interaction
  // Esc closes it - we take over so it still slides out instead of vanishing
  menu.addEventListener("cancel", function (event) {
    event.preventDefault();
    closeMenu();
  });

  // js interaction
  // swipe the drawer away with your finger, like a real app
  let startX = 0, startY = 0, movedX = 0, dragging = false, decided = false;

  panel.addEventListener("pointerdown", function (event) {
    if (event.pointerType === "mouse") return;   // finger and pen only
    startX = event.clientX;
    startY = event.clientY;
    movedX = 0;
    dragging = true;
    decided = false;
  });

  panel.addEventListener("pointermove", function (event) {
    if (!dragging) return;

    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    // the first bit of movement decides: scrolling the list, or pushing the menu away
    if (!decided) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      decided = true;
      if (Math.abs(dy) > Math.abs(dx)) {
        dragging = false;       // they are scrolling, leave them to it
        return;
      }
    }

    movedX = Math.max(0, dx);   // only let it move to the right
    panel.style.transition = "none";
    panel.style.transform = "translateX(" + movedX + "px)";
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;

    if (movedX > 70) {
      closeMenu();              // far enough, let it go from where their finger was
    } else {
      panel.style.transition = "transform 0.25s " + EASE;
      panel.style.transform = "";   // not far enough, spring it back
    }
  }

  panel.addEventListener("pointerup", endDrag);
  panel.addEventListener("pointercancel", endDrag);

  // js interaction
  // help answers open and close inside the menu
  document.querySelectorAll(".faq__q").forEach(function (question) {
    question.addEventListener("click", function () {
      const item = question.closest(".faq__item");
      const isOpen = item.classList.toggle("is-open");
      question.setAttribute("aria-expanded", isOpen);
    });
  });

  // security feature
  // show the signed in email (set as text, so an odd email can't break the menu)
  const accountEmail = menu.querySelector(".menu__account-email");
  if (accountEmail) accountEmail.textContent = signedInAs;

  // js interaction
  // log out: forget the account, then go to Welcome with a short message
  const logOutBtn = menu.querySelector("[data-log-out]");
  if (logOutBtn) {
    logOutBtn.addEventListener("click", async function () {
      logOutBtn.disabled = true;

      // sign out of the real account first (Firebase). It is only loaded when
      // needed, so pages without accounts stay fast
      try {
        const accounts = await import("../js/firebase.js");
        await accounts.signOutUser();
      } catch (e) {
        // security feature
        // still signed in, so say so. Someone on a shared computer needs to know
        logOutBtn.disabled = false;
        logOutBtn.textContent = "Could not log out. Try again";
        return;
      }

      // security feature
      // forget the account, and any answers the next person could read
      fixit.signOut();
      fixit.clear();

      window.location.href = "../Arleia Page 1/index.html?loggedout=1";
    });
  }

  // the "You've been logged out" message, shown at the bottom for a few seconds
  if (new URLSearchParams(window.location.search).get("loggedout") === "1") {
    const toast = document.createElement("p");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.textContent = "You\u2019ve been logged out.";
    document.body.appendChild(toast);
    window.setTimeout(function () { toast.classList.add("is-hiding"); }, 3500);
    window.setTimeout(function () { toast.remove(); }, 4000);

    // tidy the address bar so a refresh doesn't show the message again
    window.history.replaceState(null, "", window.location.pathname);
  }

  // tick the page you are already on so you know where you are
  const here = window.location.pathname.split("/").pop();
  document.querySelectorAll("a.menu__link").forEach(function (link) {
    if (link.getAttribute("href").split("/").pop() === here) {
      link.setAttribute("aria-current", "page");
    }
  });

  // look for news about reports sent from this device. It needs the database code,
  // so it is left off the report steps, and off everything if nothing has been sent.
  // My reports and View report load their own reports, so they do this themselves
  const newsPages = ["", "index.html", "report-sent.html", "reports-map.html"];
  if (newsPages.includes(here) && Object.keys(fixit.seen()).length) {
    window.addEventListener("load", function () {
      import("../js/updates.js")
        .then(function (updates) { updates.watchReports({ checkNow: true }); })
        .catch(function () {});   // no signal, so there is no news either
    });
  }
})();
