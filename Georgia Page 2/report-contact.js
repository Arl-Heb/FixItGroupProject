// Georgia Page 2 - Contact details interactions

const contactForm =
  document.getElementById("contactForm");

const contactName =
  document.getElementById("contactName");

const contactEmail =
  document.getElementById("contactEmail");

const contactPhone =
  document.getElementById("contactPhone");

const contactUpdates =
  document.getElementById("contactUpdates");

const updatesError =
  document.getElementById("updatesError");


// Restore saved answers
if (window.fixit) {

  contactName.value =
    window.fixit.get("name");

  contactEmail.value =
    window.fixit.get("email");

  contactPhone.value =
    window.fixit.get("phone");

  const savedUpdates =
    window.fixit.get("updates");

  contactUpdates.checked =
    savedUpdates === true ||
    savedUpdates === "true";

}


// Save answers while typing
function saveContactDraft() {

  if (!window.fixit) return;

  window.fixit.save(
    "name",
    contactName.value.trim()
  );

  window.fixit.save(
    "email",
    contactEmail.value.trim()
  );

  window.fixit.save(
    "phone",
    contactPhone.value.trim()
  );

  window.fixit.save(
    "updates",
    contactUpdates.checked
  );

}


contactName.addEventListener(
  "input",
  saveContactDraft
);

contactEmail.addEventListener(
  "input",
  function () {
    saveContactDraft();
    validateUpdates(false);
  }
);

contactPhone.addEventListener(
  "input",
  function () {
    saveContactDraft();
    validateUpdates(false);
  }
);

contactUpdates.addEventListener(
  "change",
  function () {
    saveContactDraft();
    validateUpdates(false);
  }
);


// If updates are requested,
// an email or phone number is needed
function validateUpdates(shouldFocus) {

  const needsContact =
    contactUpdates.checked &&
    !contactEmail.value.trim() &&
    !contactPhone.value.trim();

  updatesError.hidden =
    !needsContact;

  contactEmail.classList.toggle(
    "is-invalid",
    needsContact
  );

  contactPhone.classList.toggle(
    "is-invalid",
    needsContact
  );

  contactEmail.setAttribute(
    "aria-invalid",
    needsContact ? "true" : "false"
  );

  contactPhone.setAttribute(
    "aria-invalid",
    needsContact ? "true" : "false"
  );

  if (needsContact && shouldFocus) {
    contactEmail.focus();
  }

  return !needsContact;

}


// Continue
contactForm.addEventListener(
  "submit",
  function (event) {

    event.preventDefault();

    saveContactDraft();


    // Let the browser validate email formatting
    if (
      contactEmail.value &&
      !contactEmail.validity.valid
    ) {

      contactEmail.reportValidity();
      contactEmail.focus();

      return;
    }


    if (!validateUpdates(true)) {
      return;
    }


    window.location.href =
      "../Georgia Page 3/report-check.html";

  }
);
