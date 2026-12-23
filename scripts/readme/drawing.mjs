// small helpers for drawing the README pictures

export const n = value => +(+value).toFixed(2);
const more = extra => extra ? " " + extra : "";
export const shape = (d, fill, extra) => `<path d="${d}" fill="${fill}"${more(extra)}/>`;
export const line = (d, colour, width) => shape(d, "none", `stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`);
export const box = (x, y, w, h, fill, round = 0, extra = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${round ? ` rx="${round}"` : ""}${more(extra)}/>`;
export const dot = (x, y, r, fill, extra) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${more(extra)}/>`;
export const oval = (x, y, rx, ry, fill, extra) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${fill}"${more(extra)}/>`;
export const at = (x, y, what, extra = "") => `<g transform="translate(${n(x)} ${n(y)})${extra}">${what}</g>`;
export const text = (x, y, words, fill, size = 8, anchor = "start") => `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" font-family="Arcade"${anchor === "start" ? "" : ` text-anchor="${anchor}"`}>${String(words).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
export const middle = (x, y, words, fill, size = 8) => text(x, y, words, fill, size, "middle");
// words with a dark copy behind them, so they can be read on top of anything
export const shadowed = (x, y, words, fill, size = 8) => middle(x + size / 8, y + size / 8, words, COLOURS.k, size) + middle(x, y, words, fill, size);

export const range = count => Array.from({ length: count }, (_, i) => i);
export const mix = (a, b, u) => a + (b - a) * u;
export const clamp = u => Math.max(0, Math.min(1, u));
// how far through a stretch of time we are, from 0 to 1
export const part = (t, from, to) => clamp((t - from) / (to - from));

// the letters used in sprites.mjs, and the colour each one stands for
export const COLOURS = {
  k: "#14101f", w: "#ffffff", g: "#b9c4d6", G: "#6c7891",
  o: "#ff7a1f", O: "#c94f12", y: "#ffd93b", Y: "#d9951e", r: "#e5334a", R: "#9a1d3a", p: "#ff9db0", P: "#c85a7c",
  c: "#3fbbff", b: "#2f7fd6", B: "#1c3c73", t: "#2fb59a", T: "#17695f", l: "#6fc24a", L: "#2f7d3a",
  s: "#f2b184", S: "#c57b57", n: "#8a5533", N: "#55301f", e: "#a58a74", E: "#6e5a50",
};

// turns rows of letters into pixels, with one path for each colour
export function sprite(rows, swap = {}) {
  const runs = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      let end = x;
      while (row[end] === row[x]) end += 1;
      if (row[x] !== ".") (runs[row[x]] ||= []).push(`M${x} ${y}h${end - x}v1h${x - end}z`);
      x = end;
    }
  });
  return Object.entries(runs).map(([letter, d]) => shape(d.join(""), COLOURS[swap[letter] || letter])).join("");
}
export const flipped = (what, width) => `<g transform="translate(${width} 0) scale(-1 1)">${what}</g>`;
