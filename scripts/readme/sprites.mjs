// every character and thing in the game, drawn one letter to a pixel.
// the letters are colours, listed in drawing.mjs

import { COLOURS, at, shape, sprite } from "./drawing.mjs";

// the FixIt logo
export const PIN = [
  "....BBBBBBBB....",
  "..BBccccccccBB..",
  ".BccccccccccccB.",
  ".BcccwwwwwwcccB.",
  "BcccwbwwwwbwcccB",
  "BccwbbwwwwbbwccB",
  "BccwbbbwwbbbwccB",
  "BccwwbbbbbbwwccB",
  "BccwwwbbbbwwwccB",
  "BccwwwwbbwwwwccB",
  "BcccwwwbbwwwcccB",
  ".BcccwwbbwwcccB.",
  ".BccccwbbwccccB.",
  "..BccccwwccccB..",
  "..BBccccccccBB..",
  "...BBccccccBB...",
  "....BBccccBB....",
  ".....BBccBB.....",
  "......BBBB......",
  ".......BB.......",
];

export const POSSUM = [
  "....ee..........ee....",
  "...epee........epee...",
  "...eppeeeeeeeeeppe....",
  "....eeeeeeeeeeeee.....",
  "....eeywweeywweee.....",
  "....eeykweeykweeee....",
  "....eeeeeeeeeeeeeee...",
  ".....eewwppwweeeeeeE..",
  "......ewwwwwweeeeeeEE.",
  ".....eeeweeweeeeeeeeEE",
  "....eeEeeeeeeeEeeee.EE",
  "....ee.ewwwwee.eee..EE",
  ".......ewwwwwee....EEE",
  "......eewwwweee...EEE.",
  "......eeewweeeeEEEEE..",
  ".....ppee..eppEEEE....",
];

export const DUCK = [
  "...LLLL.......",
  "..LLLLLL......",
  "..LkLLLL......",
  "yyyLLLLL......",
  ".yyLLLL.......",
  "...wwww.....g.",
  "..nnnnnggggggg",
  "..nnnggggGGgg.",
  "..nngggggggg..",
  "...gggggggg...",
];

export const GULL = [
  "...wwww.....",
  "..wwwwww....",
  "..wkwwww....",
  "rrrwwww.....",
  "...wwwwwggg.",
  "...wwwwggggG",
  "...wwwwwggGG",
  "....wwwwww..",
  ".....r.r....",
  "....rr.rr...",
];

export const EEL = [
  "....................BBBBB..",
  ".BBB......BBBBB....BByyywB.",
  "BByBBB..BBByyyBBBBBByyyyyBB",
  "B..ByyBBByy..BByyyyyy.BBBB.",
  ".....yyyy.......yyy........",
];

export const TROLLEY = [
  "rr..........................",
  ".rr.........................",
  "..Ggggggggggggggggggggggggg.",
  "..GG.g..g..g..g..g..g..g.gG.",
  "..GG.g..g..g..g..g..g..g.g..",
  "...GggggggggggggggggggggggG.",
  "...GG.g..g..g..g..g..g..gG..",
  "...GG.g..g..g..g..g..g..g...",
  "....GgggggggggggggggggggG...",
  "....GG.g..g..g..g..g..gG....",
  "....GGgggggggggggggggggg....",
  ".....GG.....................",
  ".....GG.....................",
  "....GGGGGGGGGGGGGGGGGGGG....",
  "....kkk..............kkk....",
  "...kkgkk............kkgkk...",
  "...kkgkk............kkgkk...",
  "....kkk..............kkk....",
];

export const BOOT = [
  "rrrr....",
  "wrrr....",
  "rrrr....",
  "rrrr....",
  "rrrrrr..",
  "rrrrrrr.",
  "RRRRRRRR",
];

export const CONE = [
  "...oo...",
  "...oo...",
  "..wwww..",
  "..oooo..",
  ".oooooo.",
  ".wwwwww.",
  ".oooooo.",
  "OOOOOOOO",
];

export const HAT = [
  "..yyyyy...",
  ".yyyyywy..",
  "yyyyyyyyy.",
  "YYYYYYYYYY",
];

export const MOON = [
  "...wwww...",
  "..wwwggw..",
  ".wwwwggww.",
  "wwwwwwwwww",
  "wwgwwwwwww",
  "wwwwwwwggw",
  "wwwwwwwggw",
  ".wwwgwwww.",
  "..wwwwww..",
  "...wwww...",
];

export const BONE = [
  "ww....ww",
  "wwwwwwww",
  "ww....ww",
];

export const GEM = [
  "..gg..",
  ".gkkg.",
  "gkyykg",
  "gkyykg",
  ".gkkg.",
  "..gg..",
];

export const SPARK = [
  "y..y..",
  ".yy..y",
  "..yyy.",
  ".y..yy",
  "y...y.",
];

export const BONK = [
  "y...y...y",
  ".y..y..y.",
  "..yywyy..",
  "yyywwwyyy",
  "..yywyy..",
  ".y..y..y.",
  "y...y...y",
];

export const CAN = [
  "...GGG..",
  "...GGG..",
  "..gggg..",
  ".pppppp.",
  ".pwwppp.",
  ".pwwppp.",
  ".pppppp.",
  ".pppppp.",
  ".PPPPPP.",
  "..GGGG..",
];

export const BAGS = [
  "......kk........",
  ".....kGGk.......",
  "......kk....kk..",
  "....kkkkkk.kGGk.",
  "...kkGkkkkkkkk..",
  "..kkGkkkkkkkkkk.",
  "..kGkkkkkkGkkkkk",
  ".kkkkkkkkGkkkkkk",
  ".kkkkkkkkkkkkkkk",
  "..kkkkkkkkkkkkk.",
];

export const BULB = [
  "..yyyy..",
  ".yywwyy.",
  "yywwyyyy",
  "yywyyyyy",
  "yyyyyyyy",
  ".yyyyyy.",
  "..yyyy..",
  "..GGGG..",
  "..gggg..",
  "...GG...",
];

export const DOTS = [
  "........",
  "........",
  "........",
  "........",
  "ww.ww.ww",
  "ww.ww.ww",
  "........",
  "........",
  "........",
  "........",
];

export const CAMERA = [
  "....kkkk....",
  "..kkGGGGkk..",
  "kkkkkkkkkkkk",
  "kGGkccckGyyk",
  "kGkccwcckGGk",
  "kGkcccccckGk",
  "kGGkccckGGGk",
  "kkkkkkkkkkkk",
];

export const VAN = [
  "....wwwwwwwwwwwwwwwwwwwww.",
  "...wwcccwwwwwwwwwwwwwwwwww",
  "..wwccccwwwwwwwwwwwwwwwwww",
  "..wccccckwwwwwwwwwwwwwwwww",
  ".wwccccckwwwwwwwwwwwwwwwww",
  "oooooooooooooooooooooooooo",
  "owwwwwwkwwwwwwwwwwwwwwwwwo",
  "ywwwwwwkwwwwwwwwwwwwwwwwwr",
  "gggggggggggggggggggggggggg",
  "..kkkk...........kkkk.....",
  "..kGGk...........kGGk.....",
  "...kk.............kk......",
];

export const PAPER = [
  "wwwwwwww..",
  "wbbbbwwww.",
  "wwwwwwwwww",
  "wGGGGGGGww",
  "wwwwwwwwww",
  "wGGGGGwwww",
  "wwwwwwwwww",
  "wGGGGGGwww",
  "wwwwwwwwww",
  "wwwwwwwwww",
];

export const DISK = [
  "bbbbbbbbbbbb.",
  "bbBwwwwwBbbbb",
  "bbBwwwGwBbbbb",
  "bbBwwwGwBbbbb",
  "bbBwwwwwBbbbb",
  "bbbbbbbbbbbbb",
  "bbwwwwwwwwwbb",
  "bbwGGGGGGGwbb",
  "bbwwwwwwwwwbb",
  "bbwGGGGGwwwbb",
  "bbwwwwwwwwwbb",
  "bbwwwwwwwwwbb",
];

// ---- the fixer, in pieces ----
const HEAD = [
  ".....yyyyyy.....",
  "....yyyyyywy....",
  "...yyyyyyyywy...",
  "...yyyyyyyyyy...",
  "...YYYYYYYYYYYY.",
  "...NNsssssss....",
  "...NNsskssks....",
  "...NNsskssks....",
  "....sssssssss...",
  ".....ssSSSs.....",
];
const BODY = [
  "....ooyoooyo....",
  "...oooyoooyoo...",
  "...oooyoooyoo...",
  "...owwwwwwwwo...",
  "...oooyoooyoo...",
  "....oyyyyyyo....",
];
const LEGS = {
  standing: [
    "....BBBBBBBB....",
    "....BBBBBBBB....",
    "....BBB..BBB....",
    "....BBB..BBB....",
    "....BBB..BBB....",
    "....NNN..NNN....",
    "....NNNN.NNNN...",
  ],
  striding: [
    "....BBBBBBBB....",
    "...BBBBBBBBBB...",
    "..BBBB....BBBB..",
    ".NBBB......BBBN.",
    ".NNB........BNNN",
    ".NN..........NN.",
    "................",
  ],
  passing: [
    "....BBBBBBBB....",
    ".....BBBBBB.....",
    ".....BBBBBB.....",
    "....BBBBBB......",
    "...NNN.BBB......",
    "...N...NNN......",
    ".......NNNN.....",
  ],
  jumping: [
    "....BBBBBBBB....",
    "...BBBBBBBBBB...",
    "..NBBBB.BBBBB...",
    "..NNBB....BBN...",
    "..N.......NNN...",
    "................",
    "................",
  ],
  climbing: [
    "....BBBBBBBB....",
    "....BBBBBBBB....",
    "....BBBB.BBB....",
    "....BBB..NNN....",
    "....BBB..NNN....",
    "....NNN.........",
    "....NNN.........",
  ],
};
const SPANNER = [
  ".gg.gg.",
  "gg...gg",
  "gg...gg",
  "gggGggg",
  ".ggGgg.",
  "..gGg..",
  "..gGg..",
  "..gGg..",
  "..gGg..",
  "..gGg..",
  "..gGg..",
  "..gGg..",
  "...g...",
];
const PLUNGER = [...Array(11).fill(".nn."), "rrrr", "rrrr", "RRRR"];

const sleeve = (d, vest) => shape(d, COLOURS[vest]);
const hand = d => shape(d, COLOURS.s);
const holding = (what, x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) translate(-3 -11)">${sprite(what)}</g>`;

// the fixer in every pose, feet on 0,24. the vest can be another colour
export function fixer(vest = "o", dark = "O") {
  const person = (legs, front) => sprite(HEAD) + at(0, 10, sprite(BODY, { o: vest })) + at(0, 16, sprite(LEGS[legs])) + front;
  const arm = (top, end) => sleeve(top, dark) + hand(end);
  return {
    run1: person("striding", holding(SPANNER, 15, 14, 60) + arm("M10 11h3v2h2v3h-3v-2h-2z", "M13 14h3v3h-3z")),
    run2: person("passing", holding(SPANNER, 12, 16, 75) + arm("M8 11h3v5h-3z", "M9 15h4v3h-4z")),
    stand: person("standing", holding(SPANNER, 14, 16, 20) + arm("M10 11h3v5h-3z", "M11 15h4v3h-4z")),
    cheer: person("standing", holding(SPANNER, 14, 5, 15) + arm("M10 8h3v5h-3z", "M11 5h4v4h-4z")),
    climb1: person("climbing", holding(SPANNER, 3, 18, -150) + arm("M10 9h3v4h-3z", "M11 5h4v4h-4z")),
    climb2: person("passing", holding(SPANNER, 3, 18, -150) + arm("M10 11h4v3h-4z", "M13 9h4v4h-4z")),
    swing: person("climbing", holding(SPANNER, 17, 5, 40) + arm("M10 9h3v4h-3z", "M12 5h5v4h-5z")),
    jump: person("jumping", holding(SPANNER, 15, 6, 30) + arm("M10 9h4v3h-4z", "M13 5h4v4h-4z") + arm("M2 7h3v5h-3z", "M1 4h4v3h-4z")),
    plunge1: person("standing", arm("M9 11h5v3h-5z", "M13 10h3v4h-3z") + at(13, 3, sprite(PLUNGER))),
    plunge2: person("standing", arm("M9 12h5v3h-5z", "M13 13h3v4h-3z") + at(13, 9, sprite(PLUNGER.slice(0, 13)))),
    photo: person("standing", arm("M9 10h4v3h-4z", "M12 9h3v4h-3z") + at(12, 4, sprite(CAMERA))),
    point: person("standing", arm("M9 10h5v3h-5z", "M14 10h4v3h-4z")),
  };
}
