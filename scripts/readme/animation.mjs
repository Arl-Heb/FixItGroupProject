// turns "where is it at time t" into css keyframes. everything moves in steps,
// 12 a second, the way an old game does

import { n, range } from "./drawing.mjs";

const RATE = 12;
const KEYS = ["x", "y", "turn", "wide", "tall", "see"];
const REST = [0, 0, 0, 1, 1, 1];

function css([x, y, turn, wide, tall, see]) {
  const parts = [`translate(${n(x)}px,${n(y)}px)`];
  if (turn) parts.push(`rotate(${n(turn)}deg)`);
  if (wide !== 1 || tall !== 1) parts.push(`scale(${n(wide)},${n(tall)})`);
  return `transform:${parts.join(" ")};opacity:${n(see)}`;
}

export function animator(length, still) {
  const rules = [];
  const names = {};
  const moves = (where, what) => {
    const pose = t => { const p = where(t); return KEYS.map((key, i) => +(p[key] ?? REST[i])); };
    const list = range(length * RATE).map(i => pose(i / RATE + 0.001));
    // nobody sees where a hidden piece is, so it stays put until it's needed
    for (let i = 1; i < list.length; i++) if (!list[i][5]) list[i] = [...list[i - 1].slice(0, 5), 0];
    const steps = list.map(css);
    if (steps.every(step => step === steps[0])) {
      if (!list[0][5]) return "";
      return steps[0] === css(REST) ? what : `<g style="${steps[0]}">${what}</g>`;
    }
    const frames = steps.map((step, i) => i && step === steps[i - 1] ? "" : `${n(i / steps.length * 100)}%{${step}}`).join("");
    const resting = css(pose(still));
    // pieces that move the same way share one rule
    const name = names[frames] ||= `m${rules.length}`;
    if (name === `m${rules.length}`) rules.push(`.${name}{${resting};animation:${name} ${length}s step-end infinite}@keyframes ${name}{${frames}}`);
    return `<g class="${name}">${what}</g>`;
  };
  // for things in the game, which only ever sit on whole pixels
  const pixels = (where, what) => moves(t => { const p = where(t); return { ...p, x: Math.round(p.x || 0), y: Math.round(p.y || 0) }; }, what);
  const during = (from, to, what) => moves(t => ({ see: t >= from && t < to ? 1 : 0 }), what);
  const blinking = (from, to, speed, what) => moves(t => ({ see: t >= from && t < to && ((t - from) * speed) % 1 < 0.6 ? 1 : 0 }), what);
  return { moves, pixels, during, blinking, styles: () => rules.join("\n") };
}
