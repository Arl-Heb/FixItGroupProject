// the arcade machine around the game

import { COLOURS as C, at, box, dot, line, middle, mix, oval, shape, sprite } from "./drawing.mjs";
import { PIN } from "./sprites.mjs";
import { fixing, game, jumping, steering } from "./game.mjs";

export const DEFS = `<linearGradient id="room" x2="0" y2="1"><stop stop-color="#150d26"/><stop offset="1" stop-color="#2a1236"/></linearGradient><linearGradient id="wood"><stop stop-color="#6a3b22"/><stop offset=".5" stop-color="#9a5c34"/><stop offset="1" stop-color="#5a301c"/></linearGradient><linearGradient id="sunset" x2="0" y2="1"><stop stop-color="#ffe45c"/><stop offset=".5" stop-color="#ff8a2a"/><stop offset="1" stop-color="#e5334a"/></linearGradient><linearGradient id="panel" x2="0" y2="1"><stop stop-color="#3a3048"/><stop offset="1" stop-color="#17121f"/></linearGradient><radialGradient id="corners" r=".72"><stop offset=".74" stop-opacity="0"/><stop offset="1" stop-opacity=".5"/></radialGradient><radialGradient id="ball" cx=".35" cy=".3" r=".8"><stop stop-color="#ff9a8a"/><stop offset=".4" stop-color="#e5334a"/><stop offset="1" stop-color="#7a1028"/></radialGradient>`;

// below is an old glass screen, with the lines you could see up close
export function tube(x, y, w, h, scale, what) {
  const wide = w * scale, tall = h * scale;
  return `<defs><clipPath id="tube"><rect x="${x}" y="${y}" width="${wide}" height="${tall}" rx="14"/></clipPath><pattern id="lines" width="6" height="${scale}" patternUnits="userSpaceOnUse"><rect width="6" height="${scale / 3}" opacity=".25"/></pattern></defs><g clip-path="url(#tube)"><g transform="translate(${x} ${y}) scale(${scale})" shape-rendering="crispEdges">${what}</g>`
    + box(x, y, wide, tall, "url(#lines)") + box(x, y, wide, tall, "url(#corners)") + shape(`M${x + wide * 0.05} ${y + tall}L${x + wide * 0.38} ${y}h${wide * 0.18}L${x + wide * 0.23} ${y + tall}z`, C.w, 'opacity=".04"') + "</g>";
}

function sign(moves, w, tall) {
  const middleX = w / 2, low = 18 + tall;
  const stripe = (from, to, wide, colour) => shape(`M${from} ${low}L${to} 18h${wide}L${from + wide} ${low}z`, colour) + shape(`M${w - from} ${low}L${w - to} 18h${-wide}L${w - from - wide} ${low}z`, colour);
  return box(34, 10, w - 68, tall + 16, "#0a0713", 10) + box(42, 18, w - 84, tall, "#0f2f6e", 6) + stripe(56, 180, 40, C.o) + stripe(106, 230, 16, C.y)
    + `<g transform="translate(${middleX - 168} ${18 + tall / 2 - 46}) scale(4.6)" shape-rendering="crispEdges">${sprite(PIN)}</g>` + middle(middleX + 51, 18 + tall / 2 + 32, "FIXIT", "#081a40", 50) + middle(middleX + 46, 18 + tall / 2 + 27, "FIXIT", C.w, 50)
    + moves(t => ({ see: 0.05 + 0.05 * (Math.floor(t * 5) % 3) }), box(42, 18, w - 84, tall, C.w, 6));
}

function controls(moves, w, y) {
  const left = w * 0.23;
  const stick = oval(left, y + 70, 52, 20, "#0a0713") + oval(left, y + 66, 40, 14, "#4a3f60") + moves(t => ({ x: left, y: y + 64, turn: 18 * steering(t) }), line("M0 0V-44", "#c9d4e6", 9) + line("M-2 0V-44", C.w, 2) + dot(0, -56, 21, "url(#ball)")) + middle(left, y + 100, "MOVE", C.w, 12);
  const button = (x, light, dark, name, pressed) => oval(x, y + 66, 34, 16, "#0a0713") + moves(t => ({ y: pressed(t) ? 6 : 0 }), shape(`M${x - 28} ${y + 52}v8a28 12 0 0 0 56 0v-8z`, dark) + oval(x, y + 52, 28, 12, light) + oval(x - 6, y + 49, 14, 4, C.w, 'opacity=".5"')) + middle(x, y + 100, name, C.w, 12);
  const start = w * 0.453;
  return shape(`M20 ${y}H${w - 20}L${w} ${y + 112}H0z`, "url(#panel)") + shape(`M20 ${y}H${w - 20}L${w - 18} ${y + 6}H18z`, "#6a5a86") + box(0, y + 112, w, 12, C.o) + stick
    + button(w * 0.79 - 84, C.y, C.Y, "FIX", fixing) + button(w * 0.79, C.r, C.R, "JUMP", jumping) + middle(start, y + 36, "1 PLAYER", C.c, 11) + dot(start, y + 60, 13, "#0a0713") + moves(t => ({ x: start, y: y + (t > 1.5 && t < 1.8 ? 60 : 58) }), dot(0, 0, 11, "#f4f0ff") + dot(-3, -3, 3, C.w));
}

function coinSlots(moves, w, y, h) {
  const slot = side => at(w / 2 + side * 62, y + 14, box(-34, 0, 68, 60, "#3a3048", 6) + box(-22, 8, 44, 30, C.R, 4) + moves(t => ({ see: t < 2.4 && (t * 2.4) % 1 > 0.6 ? 0.35 : 1 }), box(-20, 10, 40, 26, C.r, 3)) + middle(0, 29, "20c", C.w, 12) + box(-2, 42, 4, 16, "#05060f"));
  const coin = moves(t => { const u = (t - 0.95) / 0.45; return { see: u > 0 && u < 1 ? 1 : 0, x: w / 2 - 62, y: mix(y - 60, y + 58, u * u) }; }, dot(0, 0, 13, C.Y) + dot(-1, -1, 11, C.y) + middle(0, 5, "20", C.Y, 9));
  return box(170, y, w - 340, h - y + 20, "#2b2340", 8) + box(178, y + 8, w - 356, h - y + 20, "#100b1c", 6) + slot(-1) + slot(1) + coin;
}

export function cabinet(animation, { w, h, sign: tall, screen: [wide, high, scale] }) {
  const { moves } = animation;
  const x = (w - wide * scale) / 2, y = tall + 44, bottom = y + high * scale;
  const sides = box(14, 0, w - 28, h, "#1c1530") + box(14, 0, 30, h, "url(#wood)") + box(w - 44, 0, 30, h, "url(#wood)") + ["o", "y", "c"].map((colour, i) => box(18 + i * 8, 0, 5, h, C[colour]) + box(w - 23 - i * 8, 0, 5, h, C[colour])).join("");
  return box(0, 0, w, h, "url(#room)") + sides + sign(moves, w, tall) + box(x - 20, y - 12, wide * scale + 40, high * scale + 26, "#0a0713", 18) + tube(x, y, wide, high, scale, game(animation, wide, high))
    + controls(moves, w, bottom + 22) + (h > bottom + 146 ? coinSlots(moves, w, bottom + 156, h) : "");
}
export const WIDE = { w: 1000, h: 846, sign: 96, screen: [320, 200, 2.8] };
export const PHONE = { w: 640, h: 980, sign: 106, screen: [172, 200, 3] };
