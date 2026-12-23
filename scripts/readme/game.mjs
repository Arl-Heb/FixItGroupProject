// the game itself: a title screen, three stages and the score table

import { COLOURS as C, at, box, flipped, middle, mix, part, range, shadowed, shape, sprite, text } from "./drawing.mjs";
import { BONK, BOOT, DUCK, EEL, GULL, HAT, PIN, POSSUM, SPARK, TROLLEY, fixer } from "./sprites.mjs";
import { BEAM, SKYLINE, buildings, lostThings, moon, road, sky, skyline, stars, streetlight, supermarket } from "./street.mjs";

export const LENGTH = 20;
export const STILL = 9.7;
const GROUND = 150;
// where things are along the street
const LAMP = 100, DRAIN = 342, BAY = 900;
// when each part starts
const STAGE1 = 2.6, LIGHT_ON = 5, STAGE2 = 5.9, UNBLOCKED = 8.8, STAGE3 = 10.3, ABOARD = 13.1, CRASH = 15.1, SCORES = 16.3;

const half = (t, speed) => Math.floor(t * speed) % 2;
const pose = (t, speed, one, two) => half(t, speed) ? one : two;

// how the joystick and buttons are being pressed, so the cabinet can match the game
export const steering = t => t < STAGE1 || t > SCORES ? 0 : t < 3.5 || (t > STAGE2 && t < 7.3) || (t > STAGE3 && t < CRASH) ? 1 : 0;
export const fixing = t => (t > 4.45 && t < 5.05 && half(t, 10)) || (t > 7.3 && t < UNBLOCKED && half(t - 7.3, 5));
export const jumping = t => (t > 12.7 && t < 13) || (t > 8.8 && t < 9);

const title = (x, y, words, size) => middle(x + size / 11, y + size / 11, words, "#0b2f6a", size) + middle(x + size / 22, y + size / 22, words, C.b, size) + middle(x, y, words, "url(#sunset)", size);

export function game({ pixels, during, blinking }, w, h) {
  const centre = w / 2;
  const seat = Math.round(w * 0.36); // where the trolley sits on the screen
  const start = LAMP - w * 0.55, flooded = DRAIN - w * 0.5, chased = flooded + 190, finish = BAY - w * 0.62;
  const camera = t => {
    if (t < STAGE2) return start;
    if (t < 7.3) return mix(start, flooded, part(t, STAGE2, 7.3));
    if (t < ABOARD) return mix(flooded, chased, part(t, STAGE3, ABOARD));
    return mix(chased, finish, part(t, ABOARD, CRASH));
  };
  const shake = t => t >= CRASH && t < CRASH + 0.5 ? (half(t, 12) ? 2 : -2) : 0;
  const boxed = what => box(0, 24, w, h - 37, "#070a22") + at(0, 26, stars(w, h - 46, 40, [C.w, "#4a5aa8"])) + what;

  // stage 1: a possum has chewed through the streetlight
  const possum = pixels(t => {
    const u = t - 4.75;
    if (u < 0) return { x: LAMP - 32, y: GROUND - 104 + half(t, 4) };
    if (u < 0.7) return { x: LAMP - 32 - u * 36, y: GROUND - 104 - 120 * u * (0.55 - u) + u * u * 190 };
    return u < 2.6 ? { x: LAMP - 57 - (u - 0.7) * 50, y: GROUND - 16 - half(u, 8) } : { see: 0 };
  }, sprite(POSSUM));
  const flicker = t => t >= LIGHT_ON ? 1 : t < 4.6 && [0.1, 0.5, 0.62].some(k => Math.abs(t % 1.3 - k) < 0.05) ? 0.5 : 0;
  const brokenLight = at(LAMP, GROUND, streetlight(pixels(t => ({ see: flicker(t) }), BEAM)));
  const sparks = pixels(t => ({ see: t < 4.7 && (t * 3) % 1 < 0.35 ? 1 : 0, x: LAMP - 26, y: GROUND - 82 }), sprite(SPARK)) + during(4.7, 5, at(LAMP - 22, GROUND - 106, sprite(BONK)));

  // stage 2: a blocked drain, and two ducks who liked it that way
  const drained = t => part(t, 8.9, 10);
  const pipe = box(DRAIN - 3, GROUND + 3, 8, 20, "#2c3a4e") + box(DRAIN - 3, GROUND + 20, 190, 10, "#2c3a4e") + box(DRAIN - 3, GROUND + 20, 190, 1, "#7f93ad") + range(6).map(i => box(DRAIN + 20 + i * 30, GROUND + 19, 4, 12, "#54677f")).join("") + box(DRAIN - 1, GROUND + 3, 4, 19, "#0f1826") + box(DRAIN - 1, GROUND + 22, 188, 6, "#0f1826");
  const rushing = pixels(t => ({ see: t >= 8.8 && t < 10.4 ? 1 : 0, x: DRAIN - 1, y: GROUND + 3, tall: Math.max(0.01, part(t, 8.8, 9)) }), box(0, 0, 4, 20, C.c))
    + pixels(t => ({ see: t >= 9 && t < 11 ? 1 : 0, x: DRAIN - 1 + part(t, 10.2, 11) * 186, y: GROUND + 22, wide: Math.max(0.01, t > 10.2 ? 1 - part(t, 10.2, 11) : part(t, 9, 9.6)) }), box(0, 0, 186, 6, C.c) + range(12).map(i => box(i * 15, 1 + i % 3, 6, 1, "#c8f0ff")).join(""))
    + pixels(t => ({ see: t >= 9.2 && t < 11.1 ? 1 : 0, x: DRAIN + 4 + (t - 9.2) * 86, y: GROUND + 23 + Math.round(Math.sin(t * 9) / 2) }), sprite(EEL));
  const grate = range(4).map(i => box(DRAIN - 7 + i * 4, GROUND - 1, 3, 4, "#8a98b0")).join("") + box(DRAIN - 9, GROUND - 1, 20, 1, "#c9d4e6");
  const flood = pixels(t => ({ see: t < 10 ? 1 : 0, x: DRAIN, y: GROUND + 1, wide: 1 - 0.85 * drained(t), tall: Math.max(0.05, 1 - drained(t)) }), box(-72, -7, 144, 8, C.b, 0, 'opacity=".9"') + box(-72, -7, 144, 1, "#c8f0ff") + range(9).map(i => box(-66 + i * 16, -5 + (i % 3) * 2, 7, 1, C.c)).join(""))
    + pixels(t => ({ see: t >= 8.8 && t < 10 ? 1 : 0, x: DRAIN, y: GROUND - 4 + drained(t) * 4 }), range(3).map(i => box(-12 + i * 3, -1 + i * 2, 24 - i * 6, 1, C.w)).join(""));
  const duck = (x, lag) => pixels(t => { const now = Math.min(t, 9); return { x: DRAIN + x + 2 * Math.sin(now * 2 + lag), y: GROUND - 15 + 0.8 * Math.sin(now * 5 + lag * 2) + 6 * drained(t) }; }, sprite(DUCK));
  const boot = pixels(t => { const u = t - 8.75; return { see: u >= 0 && u < 1.3 ? 1 : 0, x: DRAIN + u * 34, y: Math.min(GROUND - 7, GROUND - 12 - 150 * u * (0.75 - u)) }; }, sprite(BOOT));

  // stage 3: a runaway trolley, with a seagull driving
  const bay = at(BAY + 20, GROUND, box(16, -36, 2, 36, "#5a6684") + box(2, -44, 32, 13, C.b) + middle(18, -34, "BAY", C.w)) + range(4).map(i => at(BAY + 40 + i * 9, GROUND - 18, sprite(TROLLEY))).join("");
  const rattle = t => -half(t, 10);
  const trolleyAt = t => t < ABOARD ? mix(-60, seat - 6, part(t, 11.2, ABOARD)) : seat - 6;
  const trolley = pixels(t => ({ see: t >= 11.2 && t < SCORES ? 1 : 0, x: trolleyAt(t) + shake(t) + (t > CRASH ? 3 : 0), y: GROUND - 18 + (t < CRASH ? rattle(t) : 0) }), sprite(TROLLEY));
  const gull = pixels(t => ({ see: t >= 11.2 && t < CRASH ? 1 : 0, x: trolleyAt(t) + 17, y: GROUND - 28 + rattle(t) }), flipped(sprite(GULL), 12))
    + pixels(t => { const u = t - CRASH; return { see: u >= 0 && u < 1.2 ? 1 : 0, x: seat + 11 + u * 70, y: GROUND - 28 - u * 70 }; }, flipped(sprite(GULL), 12) + shape("M2 3l-4 -7l8 5z", C.w));
  const speed = range(6).map(i => pixels(t => ({ see: t >= ABOARD + 0.1 && t < CRASH ? 1 : 0, x: w - ((t * 260 + i * 47) % (w + 40)), y: 44 + i * 17 }), box(0, 0, 22, 1, C.w, 0, 'opacity=".6"'))).join("");

  // the fixer: along the street, off the ground, and what they're doing
  const ladder = LAMP - 12;
  const acting = t => {
    const running = pose(t, 8, "run1", "run2");
    if (t < 3.5) return [mix(ladder - 95, ladder, part(t, STAGE1, 3.5)), 0, running];
    if (t < 4.45) return [ladder, 62 * part(t, 3.5, 4.45), pose(t, 8, "climb1", "climb2")];
    if (t < 5.35) return [ladder, 62, t < 5.05 ? pose(t, 10, "swing", "climb1") : "swing"];
    if (t < STAGE2) return [ladder, 62 * (1 - part(t, 5.35, 5.75)), t < 5.75 ? "climb1" : "stand"];
    if (t < 7.3) return [mix(ladder, DRAIN - 19, part(t, STAGE2, 7.3)), 0, running];
    if (t < UNBLOCKED) return [DRAIN - 19, 0, pose(t - 7.3, 5, "plunge2", "plunge1")];
    if (t < STAGE3) return [DRAIN - 19, 8 * Math.sin(part(t, 8.8, 9.2) * Math.PI), t < 9.2 ? "jump" : "cheer"];
    const lead = camera(12.7) + seat + 22;
    if (t < 12.7) return [mix(DRAIN - 19, lead, part(t, STAGE3, 12.7)), 0, running];
    if (t < 13.2) { const u = part(t, 12.7, 13.2); return [mix(lead, camera(13.2) + seat + 4, u), 30 * Math.sin(u * Math.PI * 0.8) + 8 * u, "jump"]; }
    if (t < CRASH) return [camera(t) + seat + 4, 13 + half(t, 8), pose(t, 4, "jump", "cheer")];
    const u = part(t, CRASH, CRASH + 0.5);
    return [finish + seat + 4 + 30 * part(t, CRASH, CRASH + 0.3), 13 * (1 - u) + 34 * Math.sin(u * Math.PI), u < 1 ? "jump" : "cheer"];
  };
  const poses = Object.entries(fixer());
  const player = pixels(t => { const [x, up] = acting(t); return { see: t >= STAGE1 && t < SCORES ? 1 : 0, x: Math.round(x) - Math.round(camera(t)) + shake(t), y: GROUND - 23 - up }; },
    poses.map(([name, what]) => pixels(t => ({ see: t >= STAGE1 && t < SCORES && acting(t)[2] === name ? 1 : 0 }), what)).join(""));

  const distant = pixels(t => ({ x: -camera(t) * 0.18 - 6 }), range(Math.ceil((w + 200) / SKYLINE)).map(i => at((i - 0.1) * SKYLINE, GROUND, skyline(i === 0))).join(""));
  const street = pixels(t => ({ x: -Math.round(camera(t)) + shake(t) }), buildings(GROUND) + at(BAY - 66, GROUND, supermarket()) + [-160, 230, 470, 590, 710].map(x => at(x, GROUND, streetlight())).join("")
    + brokenLight + bay + road(-200, 1300, GROUND, 30) + lostThings(-200, 1300, GROUND) + pipe + rushing + duck(-58, 0) + duck(34, 2) + flood + grate + possum + sparks + boot);

  // words
  const points = (when, x, y, words) => pixels(t => ({ see: t >= when && t < when + 1.1 ? 1 : 0, x, y: y - (t - when) * 14 }), shadowed(0, 0, words, C.y));
  const announce = (when, one, two) => during(when, when + 1.2, shadowed(centre, 33, one, C.c) + shadowed(centre, 44, two, C.w));
  const quack = during(9.6, 10.8, at(DRAIN + 44 - flooded, GROUND - 26, box(-28, -11, 55, 13, C.w) + box(-2, 2, 4, 3, C.w) + middle(0, 0, "QUACK!", C.k)));
  const warning = blinking(11.3, 12.6, 3, box(0, 66, w, 16, C.r) + middle(centre, 78, "RUNAWAY TROLLEY!", C.w));
  const score = [[0, "000000"], [LIGHT_ON, "000100"], [9, "000350"], [CRASH + 0.1, "000850"], [LENGTH]];
  const bars = box(0, 0, w, 24, "#05060f") + text(6, 12, "1UP", "#ff5a6a") + text(w - 5, 12, "HI SCORE", "#ff5a6a", 8, "end") + text(w - 5, 22, "999990", C.w, 8, "end") + score.slice(0, -1).map(([from, words], i) => during(from, score[i + 1][0], text(6, 22, words, C.w))).join("")
    + box(0, h - 13, w, 13, "#05060f") + range(3).map(i => at(5 + i * 13, h - 9, sprite(HAT))).join("") + text(w - 4, h - 2.5, "ARL+BRA+GEO", C.c, 8, "end");

  // before and after the game
  const big = w > 200 ? 48 : 32;
  const intro = during(0, STAGE1, boxed(at(centre - 8, 29, sprite(PIN)) + title(centre, 52 + big, "FIXIT", big) + middle(centre, 66 + big, "SAVE THE STREET", C.w)
    + [[POSSUM, "100", 88], [DUCK, "250", 94], [TROLLEY, "500", 92]].map(([who, worth, y], i) => at(centre - 60 + i * 47, big - 32, at(i === 1 ? 6 : 0, y + 16, sprite(who)) + middle(12, 138, worth, C.y))).join("")))
    + blinking(0, 1.5, 2.4, middle(centre, 176, "INSERT COIN", C.y)) + blinking(1.5, STAGE1, 6, middle(centre, 176, "1 PLAYER START", C.l));
  const table = during(SCORES, LENGTH, boxed(middle(centre, 42, "STREET FIXED!", C.l) + middle(centre, 60, "TOP FIXERS", C.r)))
    + [["ARL", C.o], ["BRA", C.c], ["GEO", C.p]].map(([who, colour], i) => during(SCORES + 0.5 + i * 0.45, LENGTH, text(centre - 72, 80 + i * 18, "1ST", colour) + text(centre - 24, 80 + i * 18, who, colour) + text(centre + 72, 80 + i * 18, "999990", colour, 8, "end"))).join("")
    + pixels(t => ({ see: t >= 18.1 ? 1 : 0, x: centre - 8, y: GROUND - 15 - 3 * half(t, 4) }), fixer().jump) + during(18.1, LENGTH, at(centre - 50, GROUND - 1, sprite(DUCK)) + at(centre + 30, GROUND - 7, sprite(POSSUM))) + blinking(18.1, LENGTH, 2, middle(centre, GROUND + 27, "EVERYONE WINS", C.w));

  return sky(w, h) + at(w - 22, 54, moon()) + distant + street + player + trolley + gull + speed
    + points(LIGHT_ON, w * 0.6, 58, "+100") + points(9, w * 0.52, 84, "+250") + points(CRASH + 0.1, w * 0.5, 72, "+500") + quack + warning + announce(2.7, "STAGE 1", "DEAD STREETLIGHT") + announce(6.6, "STAGE 2", "BLOCKED DRAIN")
    + bars + intro + table;
}
