// the small screens inside each fold, one for each part of the app, the
// buttons that open them, and the "how to play" card

import { COLOURS as C, at, box, dot, middle, mix, part, range, shadowed, shape, sprite, text } from "./drawing.mjs";
import { BAGS, BONK, BULB, CAMERA, CAN, CONE, DISK, DOTS, DUCK, HAT, PAPER, PIN, POSSUM, TROLLEY, VAN, fixer } from "./sprites.mjs";
import { tube } from "./cabinet.mjs";
import { dairy, flats, road, sky, stars, tree, villa } from "./street.mjs";

export const LOOP = 6;
export const RESTING = 5.2;
const W = 208, H = 152;
const half = (t, speed) => Math.floor(t * speed) % 2;
const orange = fixer(), blue = fixer("c", "b"), pink = fixer("p", "P");
const night = box(0, 0, W, H, "#070a22") + at(0, 14, stars(W, H - 30, 36, [C.w, "#4a5aa8"]));
const heading = (words, colour = C.c) => box(0, 0, W, 17, "#05060f") + middle(W / 2, 13, words, colour);
const frame = (x, y, w, h, colour) => shape(`M${x} ${y}h${w}v${h}h${-w}zM${x + 2} ${y + 2}v${h - 4}h${w - 4}v${4 - h}z`, colour, 'fill-rule="evenodd"');
const hole = shape("M0 4h3v-2h8v-2h12v1h7v2h4v3h-3v2h-9v1h-14v-2h-8z", "#14101f") + shape("M3 2h8v-2h12v1h7v1h-8v1h-11v1h-8z", "#8a90a8");
// words appear a letter at a time
const typed = (during, x, y, words, from, speed, colour) => words.split("").map((letter, i) => letter === " " ? "" : during(from + i / speed, LOOP, text(x + i * 8, y, letter, colour))).join("");

// step 1: pick what's wrong
function pick({ pixels, during, blinking }) {
  const kinds = [["POTHOLE", CONE, 10, 8], ["STREETLIGHT", BULB, 10, 6], ["GRAFFITI", CAN, 10, 6], ["RUBBISH", BAGS, 2, 5], ["SOMETHING ELSE", DOTS, 10, 5]];
  const chosen = t => Math.min(4, Math.floor(t / 0.8));
  const tiles = kinds.map(([, icon, x, y], i) => at(7 + i * 39, 26, box(0, 0, 37, 30, C.B) + box(0, 0, 37, 2, C.b) + at(x, y, sprite(icon), " scale(2)"))).join("");
  const scenes = [
    at(120, 124, hole) + at(108, 116, sprite(CONE)) + at(154, 116, sprite(CONE)),
    at(132, 122, box(0, -28, 3, 28, "#7a88a8") + box(-18, -30, 21, 3, C.g) + box(-22, -29, 9, 3, "#46506e") + box(-2, -3, 7, 3, "#5a6684") + at(-24, -46, sprite(POSSUM))),
    at(104, 122, box(0, -36, 70, 36, "#8a5a4a") + range(6).map(i => box(0, -31 + i * 6, 70, 1, "#6a4038")).join("") + text(4, -12, "DUCK", C.p, 16) + box(58, -13, 2, 6, C.p) + box(10, -13, 2, 5, C.p)),
    at(108, 112, sprite(BAGS)) + at(122, 112, sprite(BAGS)) + at(140, 104, box(0, 0, 26, 12, "#9a6a8a") + box(-3, 4, 5, 14, "#7a4a6a") + box(24, 4, 5, 14, "#7a4a6a") + box(0, 10, 26, 6, "#b98aa8")),
    at(118, 104, sprite(TROLLEY)) + at(126, 96, sprite(DUCK)),
  ].map((what, i) => during(i * 0.8, i === 4 ? LOOP : (i + 1) * 0.8, what)).join("");
  return box(0, 0, W, H, "#1c1c56") + at(0, 14, stars(W, 80, 30)) + heading("WHAT NEEDS FIXING?") + road(0, W, 122, 24) + tiles
    + pixels(t => ({ x: 5 + chosen(t) * 39, y: 24, see: t < 4.2 || half(t, 6) ? 1 : 0 }), frame(0, 0, 41, 34, C.y))
    + scenes + at(62, 99, pixels(t => ({ see: t < 4.2 ? 1 : 0 }), orange.point) + pixels(t => ({ see: t >= 4.2 ? 1 : 0, y: -3 * half(t, 5) }), orange.jump))
    + kinds.map(([name], i) => during(i * 0.8, i === 4 ? 4.2 : (i + 1) * 0.8, shadowed(W / 2, 72, name, C.w))).join("") + blinking(4.2, LOOP, 3, shadowed(W / 2, 72, "GOOD PICK!", C.y));
}

// step 2: put the pin on the exact spot
function pin({ pixels, during, blinking }) {
  const blocks = [[8, 24], [52, 24], [96, 24], [8, 62], [52, 62], [96, 62], [8, 100], [52, 100], [96, 100]].map(([x, y], i) => box(x, y, 34, 28, i % 4 === 1 ? C.L : "#3d4a78") + (i % 4 === 1 ? range(5).map(k => box(x + 4 + (k * 13) % 26, y + 4 + (k * 7) % 20, 4, 4, C.l)).join("") : range(4).map(k => box(x + 3 + (k % 2) * 16, y + 3 + (k > 1 ? 13 : 0), 12, 9, ["#d9a06a", "#6aa6b8", "#9ab87a", "#d98a8a"][(i + k) % 4])).join(""))).join("");
  const sea = shape(`M138 17h70v135h-62v-20h-6v-34h8v-30h-10z`, C.b) + range(12).map(i => box(150 + (i * 23) % 50, 24 + (i * 19) % 108, 7, 1, C.c)).join("");
  const stops = [[0, 24, 90], [0.7, 24, 90], [1.7, 172, 72], [2.9, 172, 72], [4, 90, 55], [LOOP, 90, 55]];
  const where = t => { const i = Math.max(0, stops.findIndex(([when]) => when > t) - 1), a = stops[i], b = stops[i + 1]; const u = part(t, a[0], b[0]); return [mix(a[1], b[1], u), mix(a[2], b[2], u)]; };
  const lifted = t => (t > 0.7 && t < 1.7) || (t > 2.9 && t < 4) ? 8 : t < 4.2 ? 4 : 0;
  return box(0, 0, W, H, "#8a90b0") + range(3).map(i => box(0, 56 + i * 38, 140, 1, "#c4c9dd") + box(46 + i * 44, 17, 1, 135, "#c4c9dd")).join("") + blocks + sea + at(73, 53, `<g transform="scale(.9)">${hole}</g>`)
    + pixels(t => ({ x: 176 + 3 * Math.sin(t * 1.05), y: 100 }), sprite(DUCK)) + at(156, 30, box(0, 8, 22, 5, C.r) + box(10, 0, 1, 8, C.w) + shape("M11 0l8 7h-8z", C.w))
    + pixels(t => { const [x, y] = where(t); return { x: x - 6, y: y - 2 }; }, box(2, 0, 9, 3, "#14101f", 0, 'opacity=".45"')) + pixels(t => { const [x, y] = where(t); return { x: x - 8, y: y - 20 - lifted(t) }; }, sprite(PIN))
    + pixels(t => ({ see: t > 4.2 ? 1 : 0, x: 90, y: 55, wide: 1 + (t * 2 % 1), tall: 1 + (t * 2 % 1) }), frame(-12, -7, 24, 14, C.y))
    + heading("WHERE IS IT?") + blinking(1.8, 2.9, 4, box(0, 116, W, 16, C.r) + middle(W / 2, 128, "OUTSIDE AUCKLAND!", C.w)) + during(4.2, LOOP, box(0, 116, W, 16, C.L) + middle(W / 2, 128, "SPOT ON!", C.w));
}

// steps 3 and 4: a few words, a photo, and your details if you like
function tell({ pixels, during }) {
  const words = "BIG HOLE. HAS A DUCK.";
  const count = t => Math.max(0, Math.min(words.length, Math.round((t - 2.4) * 9)));
  const counts = range(words.length + 1).filter(i => i % 3 === 0);
  const photo = box(0, 0, 58, 50, C.w) + box(3, 3, 52, 36, "#5a2c74") + box(3, 29, 52, 10, "#474d63") + at(12, 29, hole) + at(22, 20, sprite(DUCK)) + middle(29, 48, "OI!", C.k);
  return sky(W, 90) + at(8, 92, villa("#9ab87a", "#76965c", true)) + at(70, 92, tree()) + at(130, 92, dairy()) + road(0, W, 92, 60) + at(104, 93, hole) + pixels(t => ({ see: t < 1.8 ? 1 : 0, x: 114, y: t < 0.8 ? 94 : 84 }), sprite(DUCK))
    + at(66, 69, pixels(t => ({ see: t < 2 ? 1 : 0 }), orange.photo) + during(2, LOOP, orange.stand)) + pixels(t => ({ see: t > 1.4 && t < 1.7 ? 0.9 : 0 }), box(0, 17, W, 90, C.w)) + during(1.25, 1.4, at(78, 68, sprite(BONK)))
    + pixels(t => ({ see: t >= 1.8 ? 1 : 0, x: 138, y: 24, turn: 5 - 5 * part(t, 1.8, 2.2) }), box(2, 2, 58, 50, C.k, 0, 'opacity=".5"') + photo)
    + heading("WHAT HAPPENED?") + box(6, 108, W - 12, 38, C.w) + frame(6, 108, W - 12, 38, C.b) + typed(during, 14, 124, words, 2.4, 9, C.k)
    + counts.map((v, i) => pixels(t => ({ see: count(t) >= v && (i === counts.length - 1 || count(t) < counts[i + 1]) ? 1 : 0 }), text(W - 14, 140, `${v}/500`, C.G, 8, "end"))).join("") + during(4.9, LOOP, text(14, 140, "SENT!", C.L));
}

// what happens after it's sent
function follow({ pixels, during, blinking }) {
  const steps = ["CHECKED", "CREW ON IT", "FIXED"];
  const done = [0.8, 2.4, 4.6];
  const bar = steps.map((name, i) => at(20 + i * 72, 40, box(-9, -9, 18, 18, "#3d4a78") + during(done[i], LOOP, box(-9, -9, 18, 18, C.l) + shape("M-5 -1h2v2h2v2h2v-2h2v-2h2v-2h2v3h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2z", C.w)))).join("");
  const words = steps.map((name, i) => during(done[i], done[i + 1] || LOOP, shadowed(W / 2, 66, name, i === 2 ? C.y : C.w))).join("");
  const driving = t => t < 2.4 ? 220 : t < 3.3 ? mix(220, 150, part(t, 2.4, 3.3)) : 150;
  return sky(W, 120) + at(0, 120, flats("#5a4f8a", "#3d3568")) + at(142, 120, villa("#d98a8a", "#b5646c", true)) + road(0, W, 120, 30) + box(20, 38, 144, 4, "#3d4a78") + pixels(t => ({ x: 20, y: 38, wide: Math.max(0.01, t < 2.4 ? part(t, 0.8, 2.4) / 2 : 0.5 + part(t, 2.4, 4.6) / 2) }), box(0, 0, 144, 4, C.l)) + bar
    + pixels(t => ({ see: t < 4.4 ? 1 : 0, x: 74, y: 120 }), hole) + pixels(t => ({ x: t < 4 ? 84 : 84 - (t - 4) * 46, y: t < 3.8 ? 114 : 110 - half(t, 8) }), sprite(DUCK))
    + pixels(t => ({ x: driving(t), y: 108 - (t > 2.4 && t < 3.3 ? half(t, 10) : 0) }), sprite(VAN)) + during(0, 3.3, at(48, 97, orange.stand)) + pixels(t => ({ see: t >= 3.3 ? 1 : 0, x: 108, y: 97 }), pixels(t => ({ see: t < 4.5 && half(t, 5) ? 1 : 0 }), blue.plunge1) + pixels(t => ({ see: t < 4.5 && !half(t, 5) ? 1 : 0 }), blue.plunge2) + pixels(t => ({ see: t >= 4.5 ? 1 : 0, y: -3 * half(t, 5) }), blue.jump)) + pixels(t => ({ see: t >= 3.3 ? 1 : 0, x: 48, y: 97 - (t > 4.6 ? 3 * half(t + 0.1, 5) : 0) }), pixels(t => ({ see: t < 4.6 ? 1 : 0 }), orange.stand) + pixels(t => ({ see: t >= 4.6 ? 1 : 0 }), orange.cheer))
    + heading("REPORT FX-DUCK01") + words + blinking(4.8, LOOP, 3, shadowed(W / 2, 80, "ROAD CLEAR", C.l));
}

// reports made as a guest come with you when you make an account
function save({ pixels, during, blinking }) {
  const clock = range(5).map(i => during(i * 0.4, (i + 1) * 0.4, middle(W / 2, 78, 9 - i, C.y, 32))).join("");
  const flying = range(3).map(i => pixels(t => { const u = part(t, 2.7 + i * 0.5, 3.4 + i * 0.5); return { see: t >= 2.1 && u < 1 ? 1 : 0, x: mix(34 + i * 5, 147, u), y: mix(74 - i * 4, 78, u) - 34 * Math.sin(u * Math.PI) }; }, box(-1, -1, 12, 12, C.k) + sprite(PAPER))).join("");
  const counted = range(4).map(i => during(i ? 2.9 + i * 0.5 : 2.1, i < 3 ? 3.4 + i * 0.5 : LOOP, text(150, 112, `X${i}`, C.w))).join("");
  return night + heading("CONTINUE?") + clock + during(0, 2, middle(W / 2, 106, "KEEP YOUR REPORTS", C.w) + at(W / 2 - 8, 116, orange.stand)) + blinking(0.2, 2, 2, middle(40, 134, "LOG IN", C.l))
    + during(2, LOOP, box(18, 62, 56, 36, C.B) + frame(18, 62, 56, 36, C.b) + middle(46, 110, "GUEST", C.g) + box(128, 56, 52, 44, C.B) + frame(128, 56, 52, 44, C.y) + at(137, 62, `<g transform="scale(2.6)">${sprite(DISK)}</g>`) + shadowed(W / 2, 40, "LOADING REPORTS", C.c) + at(W / 2 - 8, 116, orange.stand)) + flying + counted
    + during(5, LOOP, box(24, 28, 160, 17, "#070a22")) + blinking(5, LOOP, 3, shadowed(W / 2, 40, "ALL SAVED!", C.l));
}

// the three of us
function team({ pixels, during, blinking }) {
  const people = [["ARLEIA", orange, C.o, "PICKS IT AND PINS IT"], ["BRADLEY", blue, C.c, "SAVES IT, TRACKS IT"], ["GEORGIA", pink, C.p, "TELLS THE STORY"]];
  const chosen = t => Math.min(2, Math.floor(t / 1.4));
  return night + heading("CHOOSE YOUR FIXER", C.y) + people.map(([name, body, colour], i) => at(9 + i * 65, 28, box(0, 0, 60, 72, "#5d6ba8") + box(0, 59, 60, 13, "#0f1c40") + middle(30, 70, name, colour) + pixels(t => ({ see: t < 4.2 && chosen(t) !== i ? 1 : 0 }), `<g transform="translate(9 9) scale(2)">${body.stand}</g>`) + pixels(t => ({ see: t >= 4.2 || chosen(t) === i ? 1 : 0, y: -2 * half(t + i * 0.1, 5) }), `<g transform="translate(9 11) scale(2)">${body.cheer}</g>`))).join("")
    + pixels(t => ({ see: t < 4.2 ? 1 : 0, x: 7 + chosen(t) * 65, y: 26 }), frame(0, 0, 64, 76, C.y)) + during(4.2, LOOP, range(3).map(i => frame(7 + i * 65, 26, 64, 76, C.y)).join(""))
    + people.map(([, , , words], i) => during(i * 1.4, (i + 1) * 1.4, middle(W / 2, 120, words, C.w))).join("") + blinking(4.2, LOOP, 3, middle(W / 2, 120, "3 PLAYER CO-OP!", C.l)) + middle(W / 2, 138, "1 REPO, 1 FIGMA FILE", C.g);
}

export const STAGES = [
  { file: "pick", scene: pick, name: "PICK A PROBLEM", label: "STAGE 1", icon: at(19, 25, `<g transform="scale(3)">${sprite(BULB)}</g>`), says: "A cursor moves over pothole, streetlight, graffiti, rubbish and something else, and lands on a duck in a trolley. Good pick!", more: "Choose the closest match: graffiti, potholes, broken streetlights, rubbish or something else. \"Other\" opens a second list with bins, playgrounds, drains, trees and trolleys. Urgent council and emergency numbers are on the same page, because FixIt isn't watched around the clock." },
  { file: "pin", scene: pin, name: "DROP THE PIN", label: "STAGE 2", icon: at(16, 14, `<g transform="scale(2.4)">${sprite(PIN)}</g>`), says: "A map pin is dropped in the sea and told it is outside Auckland, then lands right on a pothole. Spot on!", more: "Use your current location, search for an address, or move the pin on a live map by dragging, tapping or using the arrow keys. If the pin ends up outside Auckland, FixIt tells you. You can say no to sharing your location and type the address instead." },
  { file: "tell", scene: tell, name: "SAY WHAT'S UP", label: "STAGE 3", icon: at(11, 22, `<g transform="scale(3.4)">${sprite(CAMERA)}</g>`), says: "The fixer photographs a pothole with a duck in it, then types: big hole, has a duck.", more: "Describe it in up to 500 characters and choose a photo, a JPG or PNG up to 10 MB. Leave your contact details if you want updates, or leave them blank to stay anonymous. Then check everything on one page, with an edit link beside each answer." },
  { file: "follow", scene: follow, name: "FOLLOW THE FIX", label: "STAGE 4", icon: at(5, 25, `<g transform="scale(2.1)">${sprite(VAN)}</g>`), says: "A progress bar goes from checked, to crew on it, to fixed, while a crew fills the pothole and the duck walks off.", more: "Every report gets a reference number to copy, and a plain list of what happens next. My reports shows everything you've sent, newest first, and each one opens to show its progress and any replies." },
  { file: "save", scene: save, name: "SAVE YOUR GAME", label: "BONUS", icon: at(12, 16, `<g transform="scale(3.1)">${sprite(DISK)}</g>`), says: "Three reports fly from a guest folder into a saved account.", more: "You don't need an account to report something. If you make one later, or log in to one you already have, the reports you sent as a guest come with you." },
  { file: "team", scene: team, name: "MEET THE TEAM", label: "3 PLAYERS", icon: at(13, 17, `<g transform="scale(3.4)">${sprite(HAT.slice(0, 4))}</g>`) + at(13, 35, `<g transform="scale(3.4)">${sprite(HAT, { y: "c", Y: "b" })}</g>`) + at(13, 53, `<g transform="scale(3.4)">${sprite(HAT, { y: "p", Y: "P" })}</g>`), says: "Choose your fixer: Arleia picks it and pins it, Bradley saves it and tracks it, Georgia tells the story. Three player co-op!", more: "- **Arleia Hebberd:** splash, welcome, log in, pick an issue and add location, plus the repo setup, shared styles and header.\n- **Bradley Southgate:** report sent, my reports, view a report and create account, plus Firebase for accounts and saved reports.\n- **Georgia Wu:** details, contact and check your report, plus the photo check and the component library the forms are built from." },
];

export function screen(animation, stage) {
  const [w, h] = [560, 420];
  return { w, h, art: box(0, 0, w, h, "#1c1530", 10) + box(0, 0, w, 6, C.o) + box(0, 6, w, 4, C.y) + box(0, 10, w, 4, C.c) + box(12, 22, w - 24, h - 30, "#0a0713", 16) + tube(20, 30, W, H, 2.5, stage.scene(animation)) };
}
export function button({ name, label, icon }) {
  const [w, h] = [380, 84];
  return { w, h, art: box(3, 3, 374, 78, "#0a0713", 12) + box(8, 8, 364, 68, "#2b2340", 9) + box(8, 8, 364, 3, "#6a5a86", 2) + `<g shape-rendering="crispEdges">${at(12, 2, box(0, 10, 62, 60, C.B, 6) + icon)}</g>` + text(88, 36, label, C.y, 13) + text(88, 62, name, C.w, 16.5) + dot(344, 30, 11, C.R) + dot(344, 28, 11, C.r) + dot(341, 25, 3.5, C.w, 'opacity=".6"') };
}

// below is the card that sits on every arcade machine
const HOW = [[`<g transform="scale(6)">${sprite(BULB)}</g>`, 48, 60, "PICK", "What needs", "fixing?"], [`<g transform="scale(3.4)">${sprite(PIN)}</g>`, 61, 68, "PIN", "The exact", "spot"], [`<g transform="scale(6)">${sprite(CAMERA)}</g>`, 72, 48, "TELL", "Words and", "a photo"], [`<g transform="scale(4.4)">${sprite(VAN)}</g>`, 114, 53, "FOLLOW", "See what", "happens"]];
export function howToPlay({ moves }, w, h, across) {
  const wide = across === 4 ? 224 : 270, tall = across === 4 ? 210 : 214, left = (w - across * wide - (across - 1) * 18) / 2;
  const cards = HOW.map(([icon, iw, ih, name, one, two], i) => at(left + (i % across) * (wide + 18), 82 + Math.floor(i / across) * (tall + 18), box(0, 0, wide, tall, C.B, 10) + box(0, 0, wide, 5, [C.o, C.y, C.c, C.l][i], 2) + box(12, 18, 34, 30, C.y, 5) + middle(29, 42, i + 1, C.k, 18) + text(58, 43, name, C.w, 22)
    + moves(t => ({ x: wide / 2 - iw / 2, y: 82 + (28 - ih / 2) - (Math.floor(t * 2) % 4 === i ? 6 : 0) }), `<g shape-rendering="crispEdges">${icon}</g>`) + middle(wide / 2, tall - 42, one, C.g, 15) + middle(wide / 2, tall - 18, two, C.g, 15))).join("");
  return box(0, 0, w, h, "#0a0713", 14) + box(8, 8, w - 16, h - 16, "#1c1530", 10) + middle(w / 2, 56, "HOW TO PLAY", C.y, 28) + cards + middle(w / 2, h - 28, "TIME: ABOUT 2 MINUTES", C.l, across === 4 ? 18 : 20);
}
