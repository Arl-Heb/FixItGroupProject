// the city the game is set in: houses, shops, streetlights and what's under the road

import { COLOURS as C, at, box, middle, range, shape, sprite } from "./drawing.mjs";
import { BONE, GEM, MOON } from "./sprites.mjs";

// below draws one window, with the light on or off
const pane = (x, y, w, h, on) => box(x, y, w, h, on ? "#ffd97a" : "#223a66") + box(x + Math.floor(w / 2), y, 1, h, "#182444") + box(x, y + Math.floor(h / 2), w, 1, "#182444");

export const villa = (wall, dark, on) => shape("M0 -30L30 -46L60 -30z", "#4a2a4a") + shape("M4 -30L30 -44L56 -30z", "#7a3f58") + box(3, -30, 54, 30, wall) + range(7).map(i => box(3, -27 + i * 4, 54, 1, dark)).join("")
  + pane(8, -24, 12, 13, on) + pane(40, -24, 12, 13, !on) + box(25, -22, 11, 22, "#5a2438") + box(27, -20, 7, 8, "#8a4a52") + box(33, -10, 1, 2, C.y) + box(0, -30, 60, 2, "#f0e4cc") + box(3, -3, 54, 3, dark)
  + range(10).map(i => box(2 + i * 6, -8, 2, 8, "#e8e2d4")).join("") + box(0, -6, 24, 1, "#e8e2d4") + box(37, -6, 24, 1, "#e8e2d4");
export const dairy = () => box(0, -44, 58, 44, "#2a7a78") + box(0, -44, 58, 3, "#1d5a5e") + box(3, -40, 52, 11, "#ffe9b0") + middle(29, -31, "DAIRY", C.r) + range(8).map(i => box(1 + i * 7, -27, 7, 6, i % 2 ? C.w : C.r)).join("") + box(4, -20, 26, 14, "#ffd97a")
  + [[6, "r"], [10, "c"], [14, "l"], [19, "p"], [24, "o"]].map(([x, colour]) => box(x, -12, 3, 6, C[colour])).join("") + box(4, -6, 26, 6, "#1d5a5e") + box(36, -20, 15, 20, "#ffd97a") + box(38, -18, 11, 18, "#4a8f9a") + box(47, -9, 1, 3, C.w)
  + box(12, -52, 3, 8, "#444a6a") + shape("M10 -56h12l-2 4h-8z", "#f6e3d0") + shape("M12 -62h8v6h-8z", C.p);
export const flats = (wall, dark) => box(0, -62, 46, 62, wall) + box(0, -62, 46, 3, dark) + range(4).map(j => range(3).map(i => pane(5 + i * 13, -56 + j * 13, 9, 8, (i * 2 + j * 3) % 4 < 2)).join("")).join("") + box(18, -9, 10, 9, dark) + box(34, -68, 4, 6, dark) + box(8, -70, 1, 8, dark) + box(5, -69, 7, 1, dark) + box(6, -66, 5, 1, dark);
export const tree = () => box(8, -14, 4, 14, C.N) + shape("M2 -26h2v-6h4v-4h6v3h4v5h3v9h-3v4h-14v-3h-4z", C.L) + shape("M4 -28h3v-4h5v3h-4v5h-4z", C.l) + [[6, -20], [13, -24], [16, -18], [10, -31]].map(([x, y]) => box(x, y, 2, 2, C.r)).join("");
export const supermarket = () => box(0, -58, 150, 58, "#d8dde8") + box(0, -58, 150, 16, C.B) + middle(75, -46, "SUPERMARKET", C.y) + box(8, -34, 62, 34, "#ffe9b0") + range(5).map(i => box(8 + i * 15, -34, 2, 34, "#8a98b0")).join("") + box(84, -30, 44, 30, "#7fd0f0") + box(105, -30, 2, 30, C.w) + box(8, -12, 62, 2, "#8a98b0");

const BEAM = shape("M-29 -82h12L6 0H-52z", "#ffe98a", 'opacity=".25"') + shape("M-27 -82h8L-6 0H-40z", "#fff6c0", 'opacity=".2"') + box(-29, -84, 12, 3, "#fffbe0");
const POST = box(-2, -84, 4, 84, "#7a88a8") + box(-1, -84, 1, 84, C.g) + box(-4, -4, 8, 4, "#5a6684") + box(-3, -30, 6, 2, "#5a6684") + box(-24, -88, 27, 4, "#7a88a8") + box(-24, -88, 27, 1, C.g) + box(-30, -87, 14, 4, "#46506e");
export const streetlight = (beam = BEAM) => beam + POST;
export { BEAM };

const STREET = [
  [-196, flats("#3f6a8a", "#2a4a68")], [-140, dairy()], [-76, tree()], [-46, villa("#d9a06a", "#b97a50", true)], [20, dairy()], [84, tree()], [108, flats("#5a4f8a", "#3d3568")], [160, villa("#6aa6b8", "#4c8498", false)], [224, villa("#d98a8a", "#b5646c", true)],
  [290, tree()], [312, flats("#3f6a8a", "#2a4a68")], [364, dairy()], [428, tree()], [450, villa("#9ab87a", "#76965c", true)], [516, flats("#8a5a6a", "#663f52")], [568, villa("#d9a06a", "#b97a50", false)], [634, tree()], [656, dairy()],
  [720, villa("#6aa6b8", "#4c8498", true)], [786, flats("#5a4f8a", "#3d3568")], [986, tree()], [1010, villa("#d98a8a", "#b5646c", true)],
];
export const buildings = ground => STREET.map(([x, what]) => at(x, ground, what)).join("");

// below is the road, and the dirt with a few lost things in it
export const road = (from, wide, y, deep) => box(from, y, wide, 3, "#c9cfdd") + box(from, y + 3, wide, 8, "#474d63") + range(Math.floor(wide / 20)).map(i => box(from + 4 + i * 20, y + 6, 9, 1, "#e8d060")).join("")
  + box(from, y + 11, wide, deep, "#5a3527") + range(Math.floor(wide / 11)).map(i => box(from + (i * 37) % (wide - 6), y + 13 + (i * 13) % (deep - 6), 2 + i % 3, 2, i % 3 ? "#70452f" : "#43261d")).join("");
export const lostThings = (from, wide, y) => range(Math.floor(wide / 131)).map(i => at(from + 60 + i * 131, y + [27, 19, 29][i % 3], sprite([BONE, GEM, BONE][i % 3]))).join("");

export const stars = (w, h, count, colours = [C.w, "#8fa8e8"]) => range(count).map(i => box((i * i * 7 + i * 47) % w, (i * i * 3 + i * 31) % h, 1, 1, colours[i % 4 ? 1 : 0])).join("");
export const sky = (w, h) => box(0, 0, w, h, "#0d1238") + box(0, 60, w, 30, "#1c1c56") + box(0, 82, w, 30, "#33246c") + box(0, 104, w, 50, "#5a2c74") + at(0, 24, stars(w, 68, Math.round(w / 5)));
export const moon = () => sprite(MOON);

// below is the skyline a long way off. the tall thin one is the Sky Tower
const FAR = "#43338a";
const TOWERS = [[0, 30, 20], [22, 44, 16], [40, 26, 22], [64, 52, 14], [80, 34, 24], [128, 40, 20], [150, 28, 26], [178, 48, 15], [195, 32, 20]].map(([x, tall, wide]) => box(x, -tall, wide, tall, FAR)).join("");
const SKY_TOWER = box(116, -98, 3, 98, FAR) + box(113, -70, 9, 4, FAR) + box(111, -66, 13, 5, FAR) + box(114, -61, 7, 3, FAR) + box(117, -112, 1, 14, FAR) + box(117, -113, 1, 1, C.r) + range(6).map(i => box(112 + i * 2, -64, 1, 1, "#ffcf6a")).join("");
const LIGHTS = range(40).map(i => box([3, 8, 13, 25, 31, 44, 52, 68, 73, 84, 92, 98, 131, 138, 143, 154, 164, 181, 187, 199][i % 20], -24 + Math.floor(i / 20) * 9 + (i * 7) % 5, 2, 2, i % 3 ? "#ffcf6a" : "#8a6a9a")).join("");
export const SKYLINE = 216;
export const skyline = tower => TOWERS + (tower ? SKY_TOWER : "") + LIGHTS;
