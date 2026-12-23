/*
  streets.js — address suggestions that come from our own list

  assets/streets.json has every street in Auckland, so suggestions show straight
  away and never wait on another service. It is only downloaded once someone
  starts typing an address or opens the reports map. scripts/streets.py makes it.
*/

let loading;

// text as plain lower case words, so "Māngere Rd" and "mangere road" match
const SHORT = {
  rd: "road", tce: "terrace", ln: "lane", hwy: "highway", ct: "court",
  pde: "parade", mt: "mount", bvd: "boulevard", blvd: "boulevard", saint: "st"
};

function toWords(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(function (word) { return SHORT[word] || word; });
}

// download the list once, and keep it ready to search
function loadStreets() {
  if (!loading) {
    loading = fetch(new URL("../assets/streets.json", import.meta.url))
      .then(function (response) {
        if (!response.ok) throw new Error("The street list did not load");
        return response.json();
      })
      .then(function (list) {
        return list.streets.map(function (entry) {
          const suburb = list.suburbs[entry[1]];
          const name = toWords(entry[0]);
          return {
            street: entry[0],
            suburb: suburb,
            lat: entry[2],
            lng: entry[3],
            name: name.join(" "),
            full: name.concat(toWords(suburb)).join(" "),
            words: name.concat(toWords(suburb), "auckland")
          };
        });
      });
    // a bad signal should not switch suggestions off for good
    loading.catch(function () { loading = null; });
  }
  return loading;
}

// "12 Queen St" is a house number and then the street. 3/12 and 12A count too
function splitNumber(text) {
  const match = text.trim().match(/^(\d+[a-z]?(?:\s*[/-]\s*\d+[a-z]?)?)\s+(.*)$/i);
  return match ? { number: match[1].replace(/\s/g, ""), rest: match[2] } : { number: "", rest: text };
}

// how good a match is, lower is better. -1 is no match at all
function score(street, typed, typedText) {
  const all = typed.every(function (word) {
    return street.words.some(function (own) { return own.startsWith(word); });
  });
  if (!all) return -1;
  // "st" could be Saint or Street, so try it both ways
  const asStreet = typedText.replace(/ st(?= |$)/, " street");
  if ([typedText, asStreet].some(function (text) { return street.name === text || street.full === text; })) return 0;
  if (street.full.startsWith(typedText)) return 1;
  return street.words[0].startsWith(typed[0]) ? 2 : 3;
}

// the best few streets for what someone has typed so far. Streets nearer to
// `near` come first when they match equally well
export async function findStreets(text, near, limit) {
  const split = splitNumber(text);
  // a postcode on the end is fine, but the list does not have them
  const typed = toWords(split.rest).filter(function (word) { return !/^\d{4}$/.test(word); });
  if (!typed.length) return [];

  const streets = await loadStreets();
  const typedText = typed.join(" ");
  const found = [];
  streets.forEach(function (street) {
    const points = score(street, typed, typedText);
    if (points > -1) found.push({ street: street, points: points, far: distance(street, near) });
  });
  found.sort(function (a, b) { return a.points - b.points || a.far - b.far; });

  return found.slice(0, limit).map(function (item) {
    return {
      label: [split.number, item.street.street].filter(Boolean).join(" ") + ", " + item.street.suburb,
      number: split.number,
      street: item.street.street,
      exact: item.points === 0,
      lat: item.street.lat,
      lng: item.street.lng
    };
  });
}

// "Saint Heliers Bay Rd" and "St Heliers Bay Road" are the same street
export function isSameStreet(a, b) {
  return toWords(a).join(" ") === toWords(b).join(" ");
}

// the suburb a spot is in, going by the closest street
export async function suburbNear(spot) {
  const streets = await loadStreets();
  let closest = null;
  let best = 5000;   // further than this is not in any of our suburbs
  streets.forEach(function (street) {
    const far = distance(street, spot);
    if (far < best) {
      best = far;
      closest = street;
    }
  });
  return closest ? closest.suburb : "";
}

// metres between two spots. Close enough over a city, and much quicker than the
// exact sum
export function distance(a, b) {
  const north = (a.lat - b.lat) * 111320;
  const east = (a.lng - b.lng) * 111320 * Math.cos(a.lat * Math.PI / 180);
  return Math.hypot(north, east);
}
