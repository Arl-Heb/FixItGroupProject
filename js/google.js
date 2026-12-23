/*
  google.js — Continue with Google, for the Welcome and Log in pages
*/

import { getExistingUser, signInWithGoogle } from "./firebase.js";

// finish starting up now, so nothing has to load between the click and the
// Google window. Browsers block a window that opens too long after a click
getExistingUser().catch(function () {});

// signs in and returns null, or a title and message to show if something stopped it
export async function continueWithGoogle(keepSignedIn) {
  try {
    const { email, missedReports } = await signInWithGoogle(keepSignedIn);
    // security feature
    // remember who signed in so the menu shows Log out
    fixit.signIn(email, keepSignedIn);

    if (missedReports.length) {
      return {
        title: "You're signed in, but some reports did not move",
        message: "Write these numbers down: " + missedReports.join(", ") + ". Your other reports are under My reports in the menu."
      };
    }
    return null;
  } catch (error) {
    return explain(error);
  }
}

function explain(error) {
  if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") {
    return { title: "Google sign-in was closed", message: "Press Continue with Google to try again, or use your email instead." };
  }
  if (error.code === "auth/popup-blocked") {
    return { title: "Your browser blocked the Google window", message: "Press Continue with Google again, or allow pop-ups for this site." };
  }
  if (error.code === "auth/network-request-failed" || error.code === "unavailable") {
    return { title: "Unable to sign in", message: "FixIt could not connect. Check your internet and try again." };
  }
  if (error.code === "auth/user-disabled") {
    return { title: "Unable to sign in", message: "This account has been switched off." };
  }
  console.error(error);
  // the Google option and this website both have to be allowed in the Firebase console
  if (error.code === "auth/operation-not-allowed" || error.code === "auth/unauthorized-domain") {
    return { title: "Google sign-in unavailable", message: "Use your email and password, or create an account." };
  }
  return { title: "Unable to sign in", message: "Something went wrong while signing you in. Please try again." };
}
