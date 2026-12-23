// draws the arcade game at the top of the README, and writes the stages under it.
// run it from the top folder with:  node scripts/readme.mjs
// GitHub doesn't run scripts in a README, so everything that moves is css
// animation inside a picture

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { animator } from "./readme/animation.mjs";
import { DEFS, PHONE, WIDE, cabinet } from "./readme/cabinet.mjs";
import { LENGTH, STILL } from "./readme/game.mjs";
import { LOOP, RESTING, STAGES, button, howToPlay, screen } from "./readme/stages.mjs";

const FONT = readFileSync("scripts/readme/press-start.woff2").toString("base64");
const plain = words => words.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// below saves one picture, with the font packed inside it
function save(file, title, { w, h, art }, styles = "") {
  writeFileSync(`readme/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${plain(title)}</title>
<style>@font-face{font-family:"Arcade";src:url(data:font/woff2;base64,${FONT}) format("woff2")}
${styles}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs>${art.includes("url(#") ? DEFS : ""}</defs>
${art}
</svg>
`);
}

mkdirSync("readme", { recursive: true });
const GAME = "FixIt, the arcade game. A road worker knocks a possum off a broken streetlight, unblocks a flooded drain under two ducks and rides a runaway trolley back to the supermarket. Arleia, Bradley and Georgia share first place on the score table.";
for (const [file, layout] of [["arcade", WIDE], ["m-arcade", PHONE]]) {
  const animation = animator(LENGTH, STILL);
  save(file, GAME, { w: layout.w, h: layout.h, art: cabinet(animation, layout) }, animation.styles());
}

const HOW = "How to play. 1, pick what needs fixing. 2, pin the exact spot. 3, tell us with words and a photo. 4, follow what happens. Time: about 2 minutes.";
for (const [file, w, h, across] of [["how-to-play", 1000, 360, 4], ["m-how-to-play", 640, 600, 2]]) {
  const animation = animator(2, 0);
  save(file, HOW, { w, h, art: howToPlay(animation, w, h, across) }, animation.styles());
}

for (const stage of STAGES) {
  const animation = animator(LOOP, RESTING);
  const picture = screen(animation, stage);
  save(stage.file, stage.says, picture, animation.styles());
  save(`${stage.file}-button`, `${stage.label}: ${stage.name}`, button(stage));
}

// below writes the folds into README.md, between the two markers
const stages = STAGES.map(({ file, label, name, says, more }) => `<details>
<summary><picture><img src="./readme/${file}-button.svg" height="66" align="middle" alt="${plain(`${label}: ${name}`)}"></picture></summary>
<br>

<picture><img src="./readme/${file}.svg" width="560" alt="${plain(says)}"></picture>

${more}

</details>
`).join("\n");
const readme = readFileSync("README.md", "utf8");
const [START, END] = ["<!-- stages: written by scripts/readme.mjs -->", "<!-- end of stages -->"];
if (!readme.includes(START) || !readme.includes(END)) throw new Error("README.md is missing the stages markers");
writeFileSync("README.md", `${readme.split(START)[0]}${START}\n${stages}${END}${readme.split(END)[1]}`);
