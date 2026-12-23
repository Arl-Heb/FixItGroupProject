// Georgia Page 1 - Details interactions

const description =
  document.getElementById("reportDescription");

const counter =
  document.getElementById("detailsCount");

const photoInput =
  document.getElementById("reportPhoto");

const photoStatus =
  document.getElementById("photoStatus");

const photoBox =
  document.querySelector(".photo-upload");

const photoPreview =
  document.getElementById("photoPreview");

const photoImage =
  document.getElementById("photoImage");

const photoRemove =
  document.getElementById("photoRemove");

const photoButtonText =
  document.getElementById("photoButtonText");

// Continue waits for this, so a photo that is still being
// made smaller does not get left behind
let photoWork = null;

// counts the photos chosen, so a slow one cannot replace a newer one
let photoTurn = 0;

// Restore saved description before updating the character counter
if (description && window.fixit) {
  const savedDescription =
    window.fixit.get("description");

  if (savedDescription) {
    description.value = savedDescription;
  }
}

// Character counter
function updateCharacterCount() {
  if (!description || !counter) return;

  counter.textContent =
    description.value.length + " / 500 characters";
}

if (description) {
  description.addEventListener(
    "input",
    updateCharacterCount
  );

  updateCharacterCount();
}

// Save the description while typing, and tidy it before the next step
const detailsForm =
  document.getElementById("detailsForm");

function checkDescription() {
  // "required" accepts a description made only of spaces,
  // which would then be missing when the report is sent
  description.setCustomValidity(
    description.value && !description.value.trim()
      ? "Please describe what happened."
      : ""
  );
}

if (description && detailsForm && window.fixit) {
  checkDescription();

  description.addEventListener(
    "input",
    function () {
      checkDescription();

      window.fixit.save(
        "description",
        description.value
      );
    }
  );

  detailsForm.addEventListener(
    "submit",
    function () {
      window.fixit.save(
        "description",
        description.value.trim()
      );
    }
  );
}


// Web API: File API
// Reads the selected file's type, size and name for client-side validation.
if (photoInput && photoStatus) {

  photoInput.addEventListener(
    "change",
    function () {

      const file =
        photoInput.files &&
        photoInput.files[0];

      // closing the file window without choosing keeps the photo they had
      if (!file && window.fixit.photo()) {
        return;
      }

      forgetPhoto();

      photoStatus.textContent = "";

      photoStatus.classList.remove(
        "field__helper--error"
      );

      if (photoBox) {
        photoBox.classList.remove(
          "is-invalid"
        );
      }


      if (!file) {
        return;
      }


      const allowedTypes = [
        "image/jpeg",
        "image/png"
      ];

      const maxSize =
        10 * 1024 * 1024;


      if (!allowedTypes.includes(file.type)) {

        photoInput.value = "";

        photoStatus.textContent =
          "Please choose a JPG or PNG image.";

        photoStatus.classList.add(
          "field__helper--error"
        );

        if (photoBox) {
          photoBox.classList.add(
            "is-invalid"
          );
        }

        return;
      }


      if (file.size > maxSize) {

        photoInput.value = "";

        photoStatus.textContent =
          "The photo must be 10 MB or smaller.";

        photoStatus.classList.add(
          "field__helper--error"
        );

        if (photoBox) {
          photoBox.classList.add(
            "is-invalid"
          );
        }

        return;
      }


      photoWork =
        preparePhoto(file, ++photoTurn);

    }
  );

  photoRemove.addEventListener(
    "click",
    function () {

      forgetPhoto();

      photoInput.value = "";
      photoStatus.textContent = "Photo removed.";
      photoInput.focus();

    }
  );

  // coming back from another step? show the photo they already chose
  if (window.fixit.photo()) {
    showPhoto(window.fixit.photo());
  }

}


function forgetPhoto() {
  photoTurn++;
  photoWork = null;
  window.fixit.savePhoto("");

  photoPreview.hidden = true;
  photoImage.removeAttribute("src");
  photoButtonText.textContent = "Choose a photo";
}

function showPhoto(photo) {
  photoImage.src = photo;
  photoPreview.hidden = false;
  photoButtonText.textContent = "Choose a different photo";
}

function showPhotoError(message) {
  photoInput.value = "";
  photoStatus.textContent = message;
  photoStatus.classList.add("field__helper--error");
  photoBox.classList.add("is-invalid");
}

// Make the photo smaller and keep it for the last step
async function preparePhoto(file, turn) {
  photoStatus.textContent = "Getting your photo ready...";

  let photo = "";
  let photosAreOn = true;

  try {
    const { shrinkPhoto } = await import("../js/photos.js");
    photo = await shrinkPhoto(file);
  } catch (error) {
    if (turn === photoTurn) {
      photoWork = null;
      showPhotoError("This photo could not be opened. Please try another one.");
    }
    return;
  }

  try {
    const { extrasAreOn } = await import("../js/firebase.js");
    photosAreOn = await extrasAreOn();
  } catch (error) {
    // no signal to ask with, so keep the photo and try when the report is sent
  }

  if (turn !== photoTurn) return;
  photoWork = null;

  if (!photosAreOn) {
    photoStatus.textContent =
      "Selected: " + file.name +
      ". Photos are not sent with reports yet, so describe what it shows above.";
    return;
  }

  if (!window.fixit.savePhoto(photo)) {
    showPhotoError("There is no room to keep this photo. You can carry on without it.");
    return;
  }

  showPhoto(photo);
  photoStatus.textContent = "Selected: " + file.name;
}

if (detailsForm) {
  detailsForm.addEventListener(
    "submit",
    async function (event) {
      if (!photoWork) return;

      event.preventDefault();
      await photoWork;

      // stay here if the photo had a problem, so they see the message
      if (!photoStatus.classList.contains("field__helper--error")) {
        detailsForm.requestSubmit();
      }
    }
  );
}
