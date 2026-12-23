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


      photoStatus.textContent =
        "Selected: " + file.name +
        ". Photos are not sent with reports yet, so describe what it shows above.";

    }
  );

}
