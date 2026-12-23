<p align="center"><a href="https://fix-it-group-project.vercel.app"><picture><source media="(max-width: 768px)" srcset="./readme/m-arcade.svg"><img src="./readme/arcade.svg" width="100%" alt="FixIt, the arcade game. A road worker knocks a possum off a broken streetlight, unblocks a flooded drain under two ducks and rides a runaway trolley back to the supermarket. Arleia, Bradley and Georgia share first place on the score table."></picture></a></p>

# FixIt

**Report a pothole, a broken streetlight or a blocked drain in about two minutes, from your phone.** [Try it live](https://fix-it-group-project.vercel.app)

Council reports often arrive without the one thing a crew needs most: exactly where the problem is. FixIt walks you through four short steps and puts the location on a live map, so there's no guessing.

- **What you can report:** potholes, graffiti, streetlights, rubbish, overflowing bins, damaged playgrounds, blocked drains, fallen trees, abandoned trolleys, or anything else you describe.
- **Where:** Auckland. The map warns you if the pin lands outside it.
- **Who it's for:** anyone. You don't need an account, and you can stay anonymous.
- **Who made it:** Arleia Hebberd, Bradley Southgate and Georgia Wu, as a Mission Ready group project.

It's a student concept and isn't connected to Auckland Council, so reports made here don't reach a real crew. In an emergency call 111.

<p align="center"><a href="https://fix-it-group-project.vercel.app"><picture><source media="(max-width: 768px)" srcset="./readme/m-how-to-play.svg"><img src="./readme/how-to-play.svg" width="100%" alt="How to play. 1, pick what needs fixing. 2, pin the exact spot. 3, tell us with words and a photo. 4, follow what happens. Time: about 2 minutes."></picture></a></p>

## Pick a stage

Press one to watch it.

<!-- stages: written by scripts/readme.mjs -->
<details>
<summary><picture><img src="./readme/pick-button.svg" height="66" align="middle" alt="STAGE 1: PICK A PROBLEM"></picture></summary>
<br>

<picture><img src="./readme/pick.svg" width="560" alt="A cursor moves over pothole, streetlight, graffiti, rubbish and something else, and lands on a duck in a trolley. Good pick!"></picture>

Choose the closest match: graffiti, potholes, broken streetlights, rubbish or something else. "Other" opens a second list with bins, playgrounds, drains, trees and trolleys. Urgent council and emergency numbers are on the same page, because FixIt isn't watched around the clock.

</details>

<details>
<summary><picture><img src="./readme/pin-button.svg" height="66" align="middle" alt="STAGE 2: DROP THE PIN"></picture></summary>
<br>

<picture><img src="./readme/pin.svg" width="560" alt="A map pin is dropped in the sea and told it is outside Auckland, then lands right on a pothole. Spot on!"></picture>

Use your current location, search for an address, or move the pin on a live map by dragging, tapping or using the arrow keys. If the same spot has been reported already, you can press Me too instead of filling in the rest. If the pin ends up outside Auckland, FixIt tells you. You can say no to sharing your location and type the address instead.

</details>

<details>
<summary><picture><img src="./readme/tell-button.svg" height="66" align="middle" alt="STAGE 3: SAY WHAT'S UP"></picture></summary>
<br>

<picture><img src="./readme/tell.svg" width="560" alt="The fixer photographs a pothole with a duck in it, then types: big hole, has a duck."></picture>

Describe it in up to 500 characters and add a photo, a JPG or PNG up to 10 MB. It's made smaller on your phone first, which also removes the hidden details of where and when it was taken. Leave your contact details if you want updates, or leave them blank to stay anonymous. Then check everything on one page, with an edit link beside each answer.

</details>

<details>
<summary><picture><img src="./readme/follow-button.svg" height="66" align="middle" alt="STAGE 4: FOLLOW THE FIX"></picture></summary>
<br>

<picture><img src="./readme/follow.svg" width="560" alt="A progress bar goes from checked, to crew on it, to fixed, while a crew fills the pothole and the duck walks off."></picture>

Every report gets a reference number to copy, and a plain list of what happens next. My reports shows everything you've sent, newest first, and each one opens to show whether it's received, in progress or fixed, plus any replies. If something changes, you get a message on the site, and a notification too if you've turned them on and have FixIt open.

</details>

<details>
<summary><picture><img src="./readme/save-button.svg" height="66" align="middle" alt="BONUS: SAVE YOUR GAME"></picture></summary>
<br>

<picture><img src="./readme/save.svg" width="560" alt="Three reports fly from a guest folder into a saved account."></picture>

You don't need an account to report something. If you make one later, or log in to one you already have, the reports you sent as a guest come with you.

</details>

<details>
<summary><picture><img src="./readme/team-button.svg" height="66" align="middle" alt="3 PLAYERS: MEET THE TEAM"></picture></summary>
<br>

<picture><img src="./readme/team.svg" width="560" alt="Choose your fixer: Arleia picks it and pins it, Bradley saves it and tracks it, Georgia tells the story. Three player co-op!"></picture>

- **Arleia Hebberd:** splash, welcome, log in, pick an issue and add location, plus the repo setup, shared styles and header.
- **Bradley Southgate:** report sent, my reports, view a report and create account, plus Firebase for accounts and saved reports.
- **Georgia Wu:** details, contact and check your report, plus the photo check and the component library the forms are built from.

</details>
<!-- end of stages -->

## Also on the map

- **Map of reports:** everything people have reported, coloured by progress. It shows the kind of problem and the spot, never the words, photo or contact details.
- **Me too:** one press each, so the Council can see how many people a problem affects.
- **Council staff page:** search and sort every report, give it to a team, reply, and mark it fixed or closed. Only people on the staff list can open it.

## How it's built

- Plain HTML, CSS and JavaScript, with no framework and nothing to install.
- [Leaflet](https://leafletjs.com) and [OpenStreetMap](https://www.openstreetmap.org) for the maps, and Nominatim to turn a pin into an address.
- Address suggestions come from `assets/streets.json`, a list of every street in Auckland, so they show straight away. Photon fills in parks, shops and landmarks.
- Firebase for accounts, reports and photos. Each person's reports are kept under their own user ID, and the map uses a separate copy with nothing private in it.
- Your answers are saved between steps, so you can go back and change one.
- Made with keyboards and screen readers in mind: real radio buttons and labelled fields, arrow keys to move the pin, and messages that say what went wrong.

Each page has its own folder, named after whoever made it. `css/base.css` holds the shared colours, buttons and forms, and `js/shared.js` builds the header and menu.

**Not finished yet:** you can't add more information once a report is sent, and updates only arrive while FixIt is open, because emails and notifications to a closed browser need a paid Firebase plan.

### Switching everything on

These are settings in the Firebase console, so they aren't part of the code. Until they're done, the pages say what isn't available and everything else keeps working.

1. **Photos, the map and the staff page:** Firestore Database > Rules. Paste in `firestore.rules` and press Publish.
2. **Continue with Google:** Authentication > Sign-in method. Add Google and switch it on. Then in Authentication > Settings > Authorised domains, add `fix-it-group-project.vercel.app`.
3. **Council staff:** the person logs in and opens the Council staff page, which shows their user ID. In Firestore Database, add a document with that ID to a collection called `staff`. It needs at least one field, such as `name`.

## Run it yourself

Serve the folder with anything that can host plain files, then open the address it gives you:

```bash
git clone https://github.com/Arl-Heb/FixItGroupProject.git
cd FixItGroupProject
npx serve
```

It uses the same Firebase project as the live site, so please don't fill it with test reports.

## Test it

The tests go through every page and step on a phone and a desktop size, using a practice copy of Firebase on your own computer, so the live one is never touched. You need [Node](https://nodejs.org) 22 and Java 21 or newer.

```bash
cd tests
npm install
npx playwright install chromium
npm test
```

They run on every pull request too. `vercel.json` holds the security headers for the live site, and a new outside service has to be added to the list in there before the browser will load it. `firestore.rules` is a copy of the database rules to paste into the Firebase console. Changing the file doesn't change the live rules.

## Where the street list comes from

`assets/streets.json` is made from [LINZ NZ Addresses](https://data.linz.govt.nz/layer/105689-nz-addresses/) (Land Information New Zealand, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), by way of [Overture Maps](https://overturemaps.org). `scripts/streets.py` makes a fresh one.

## About the arcade game

It's a cartoon, not a game you can play, sorry. `node scripts/readme.mjs` draws it, and everything that moves is CSS animation inside an SVG. If your device is set to reduce motion, it stays still.

The lettering is [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), under the SIL Open Font License.
