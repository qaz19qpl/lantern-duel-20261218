// Original paper-lantern artwork, drawn as inline SVG at runtime.
// Each spirit is a glowing lantern body with ears, horns or wings by species;
// tricks are festival glyphs. Suit icons differ by shape as well as colour.

import { SUITS } from './cards.js';

export function suitIcon(suit, size = 18) {
  const c = SUITS[suit].color;
  const paths = {
    ember: `<path d="M12 2 C14 7 19 9 19 15 a7 7 0 1 1 -14 0 C5 10 9 8 10 4 C11 7 12.5 8 13.5 8 C12.8 6 12.3 4 12 2 Z" fill="${c}"/>`,
    tide: `<path d="M12 2 C12 2 5 11 5 15.5 a7 7 0 0 0 14 0 C19 11 12 2 12 2 Z" fill="${c}"/><circle cx="9.5" cy="15" r="1.8" fill="#ffffff" opacity=".65"/>`,
    grove: `<path d="M20 4 C10 4 4 10 4 20 C14 20 20 14 20 4 Z" fill="${c}"/><path d="M5 19 C9 13 13 9 19 5" stroke="#0d3a20" stroke-width="1.6" fill="none"/>`,
    star: `<path d="M12 1 L14.6 8.6 L22.5 9 L16.2 13.8 L18.2 21.5 L12 17 L5.8 21.5 L7.8 13.8 L1.5 9 L9.4 8.6 Z" fill="${c}"/>`,
  };
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[suit]}</svg>`;
}

const EARS = {
  fox: '<path d="M28 34 L22 12 L42 26 Z M72 34 L78 12 L58 26 Z"/>',
  cat: '<path d="M30 32 L26 14 L44 26 Z M70 32 L74 14 L56 26 Z"/>',
  owl: '<path d="M30 30 L28 14 L44 24 Z M70 30 L72 14 L56 24 Z"/>',
  bear: '<circle cx="29" cy="27" r="10"/><circle cx="71" cy="27" r="10"/>',
  frog: '<circle cx="33" cy="24" r="8"/><circle cx="67" cy="24" r="8"/>',
  stag: '<path d="M32 30 C24 18 18 16 12 18 M28 24 C22 20 18 20 14 22 M68 30 C76 18 82 16 88 18 M72 24 C78 20 82 20 86 22" stroke-width="4" fill="none" stroke-linecap="round"/>',
  moth: '<ellipse cx="18" cy="46" rx="15" ry="24" transform="rotate(-24 18 46)"/><ellipse cx="82" cy="46" rx="15" ry="24" transform="rotate(24 82 46)"/>',
  dragonfly: '<ellipse cx="16" cy="38" rx="17" ry="8" transform="rotate(-28 16 38)"/><ellipse cx="84" cy="38" rx="17" ry="8" transform="rotate(28 84 38)"/>',
  crane: '<path d="M24 52 C8 44 6 30 14 20 C20 34 28 40 36 44 Z M76 52 C92 44 94 30 86 20 C80 34 72 40 64 44 Z"/>',
  heron: '<path d="M26 54 C10 48 8 32 18 22 C22 36 30 42 38 46 Z M74 54 C90 48 92 32 82 22 C78 36 70 42 62 46 Z"/>',
  koi: '<path d="M78 58 L96 42 L92 66 L96 86 L76 72 Z"/>',
  whale: '<path d="M76 40 L94 26 L90 48 L96 62 L78 58 Z"/>',
  turtle: '<path d="M20 74 a30 20 0 0 1 60 0 Z" opacity=".55"/>',
  willow: '<path d="M26 26 C20 44 20 62 26 80 M38 20 C34 42 34 64 38 84 M62 20 C66 42 66 64 62 84 M74 26 C80 44 80 62 74 80" stroke-width="4" fill="none" stroke-linecap="round"/>',
  sprite: '<path d="M50 22 C44 10 34 8 28 12 C36 20 44 24 50 22 C56 24 64 20 72 12 C66 8 56 10 50 22 Z"/>',
  flame: '<path d="M50 4 C56 16 66 20 66 32 a16 14 0 1 1 -32 0 C34 22 42 18 44 10 C46 15 48 17 50 17 C49 13 49 8 50 4 Z"/>',
};

const TRICK_GLYPHS = {
  rain: '<path d="M20 22 l-4 12 M38 16 l-4 12 M56 22 l-4 12 M74 16 l-4 12 M28 48 l-4 12 M48 44 l-4 12 M68 48 l-4 12 M38 72 l-4 12 M60 72 l-4 12" stroke-width="5" stroke-linecap="round" fill="none"/>',
  lance: '<path d="M18 84 L74 24 M74 24 L58 26 M74 24 L72 40" stroke-width="6" stroke-linecap="round" fill="none"/>',
  wave: '<path d="M8 38 C24 22 36 54 50 38 C64 22 76 54 92 38 M8 64 C24 48 36 80 50 64 C64 48 76 80 92 64" stroke-width="6" fill="none" stroke-linecap="round"/>',
  current: '<path d="M10 34 C34 18 58 50 90 30 M10 62 C34 46 58 78 90 58" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="78" cy="20" r="8"/>',
  mirror: '<ellipse cx="50" cy="46" rx="26" ry="34" fill="none" stroke-width="6"/><path d="M38 62 C44 44 54 34 64 28" stroke-width="5" fill="none" stroke-linecap="round"/>',
  salve: '<path d="M50 18 v64 M18 50 h64" stroke-width="13" stroke-linecap="round"/>',
  armor: '<path d="M50 10 L82 22 V50 C82 72 68 84 50 92 C32 84 18 72 18 50 V22 Z" fill="none" stroke-width="6"/>',
  bloom: '<circle cx="50" cy="30" r="14"/><circle cx="30" cy="48" r="14"/><circle cx="70" cy="48" r="14"/><circle cx="40" cy="68" r="14"/><circle cx="60" cy="68" r="14"/><circle cx="50" cy="50" r="10" fill="#fff3c4"/>',
  borrow: '<circle cx="38" cy="50" r="20" fill="none" stroke-width="6"/><circle cx="68" cy="38" r="12"/><path d="M52 62 l14 12" stroke-width="5" stroke-linecap="round"/>',
  falling: '<path d="M72 12 L30 62 M84 26 L46 68 M58 8 L24 48" stroke-width="6" stroke-linecap="round"/><path d="M28 66 l4 14 14 2 -11 9 3 14 -12 -8 -12 8 3 -14 -11 -9 14 -2 Z" transform="translate(0,-8)"/>',
  stars: '<path d="M24 26 l3 8 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1 Z M66 14 l3 8 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1 Z M48 56 l4 10 10 1 -8 7 3 10 -9 -6 -9 6 3 -10 -8 -7 10 -1 Z"/>',
};

let gradientSeq = 0;

export function cardArt(card) {
  const suit = SUITS[card.suit];
  const gid = `g${gradientSeq++}`;
  const sky = `<defs><radialGradient id="${gid}" cx="50%" cy="38%" r="80%">
      <stop offset="0%" stop-color="${suit.color}" stop-opacity=".95"/>
      <stop offset="55%" stop-color="${suit.deep}"/>
      <stop offset="100%" stop-color="#10142e"/>
    </radialGradient></defs>
    <rect width="100" height="100" fill="url(#${gid})"/>
    <circle cx="16" cy="16" r="1.6" fill="#fff" opacity=".8"/><circle cx="84" cy="12" r="1.3" fill="#fff" opacity=".7"/>
    <circle cx="70" cy="24" r="1.1" fill="#fff" opacity=".6"/><circle cx="26" cy="30" r="1" fill="#fff" opacity=".5"/>`;

  if (card.kind === 'trick') {
    const glyph = TRICK_GLYPHS[card.art] || TRICK_GLYPHS.stars;
    return `<svg viewBox="0 0 100 100" class="card-art" aria-hidden="true">${sky}
      <g fill="${suit.color}" stroke="${suit.color}">${glyph}</g>
      <ellipse cx="50" cy="94" rx="34" ry="5" fill="#000" opacity=".3"/></svg>`;
  }

  const ears = EARS[card.art] || EARS.cat;
  return `<svg viewBox="0 0 100 100" class="card-art" aria-hidden="true">${sky}
    <g fill="${suit.deep}" stroke="${suit.deep}">${ears}</g>
    <ellipse cx="50" cy="56" rx="27" ry="31" fill="#fff6df"/>
    <ellipse cx="50" cy="56" rx="27" ry="31" fill="${suit.color}" opacity=".38"/>
    <path d="M32 34 C40 48 40 66 32 80 M50 26 V88 M68 34 C60 48 60 66 68 80" stroke="${suit.deep}" stroke-width="2" fill="none" opacity=".55"/>
    <rect x="42" y="20" width="16" height="7" rx="2" fill="#3a2a18"/>
    <rect x="43" y="85" width="14" height="6" rx="2" fill="#3a2a18"/>
    <circle cx="41" cy="54" r="3.4" fill="#241a10"/><circle cx="59" cy="54" r="3.4" fill="#241a10"/>
    <path d="M44 66 C48 69 52 69 56 66" stroke="#241a10" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="34" cy="63" r="4" fill="${suit.color}" opacity=".65"/><circle cx="66" cy="63" r="4" fill="${suit.color}" opacity=".65"/>
    <ellipse cx="50" cy="95" rx="30" ry="4.5" fill="#000" opacity=".3"/></svg>`;
}

export function keeperPortrait(side) {
  if (side === 'rival') {
    return `<svg viewBox="0 0 100 100" class="portrait" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#1b1f42"/>
      <ellipse cx="24" cy="44" rx="17" ry="26" fill="#5b4a8a" transform="rotate(-22 24 44)"/>
      <ellipse cx="76" cy="44" rx="17" ry="26" fill="#5b4a8a" transform="rotate(22 76 44)"/>
      <ellipse cx="50" cy="54" rx="24" ry="30" fill="#e9e2ff"/>
      <path d="M40 28 C34 16 26 12 20 14 M60 28 C66 16 74 12 80 14" stroke="#cfc2ff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="41" cy="52" r="4" fill="#241a3a"/><circle cx="59" cy="52" r="4" fill="#241a3a"/>
      <path d="M43 68 C47 65 53 65 57 68" stroke="#241a3a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="38" r="5" fill="#ffd166"/></svg>`;
  }
  return `<svg viewBox="0 0 100 100" class="portrait" aria-hidden="true">
    <circle cx="50" cy="50" r="48" fill="#123a3a"/>
    <path d="M50 8 L78 34 L22 34 Z" fill="#c8552e"/>
    <ellipse cx="50" cy="58" rx="24" ry="30" fill="#ffe9c4"/>
    <path d="M31 46 C38 60 38 72 31 84 M50 34 V88 M69 46 C62 60 62 72 69 84" stroke="#d98a3d" stroke-width="2" fill="none" opacity=".7"/>
    <circle cx="41" cy="56" r="4" fill="#2a1a0c"/><circle cx="59" cy="56" r="4" fill="#2a1a0c"/>
    <path d="M43 70 C47 73 53 73 57 70" stroke="#2a1a0c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="44" r="5" fill="#ff7a45"/></svg>`;
}

export function cardBack() {
  return `<svg viewBox="0 0 100 140" class="back-art" aria-hidden="true">
    <rect width="100" height="140" fill="#232a5e"/>
    <rect x="7" y="7" width="86" height="126" rx="8" fill="none" stroke="#ffd166" stroke-width="2.5"/>
    <ellipse cx="50" cy="66" rx="24" ry="30" fill="#fff0cf"/>
    <path d="M34 44 C40 58 40 76 34 90 M50 38 V96 M66 44 C60 58 60 76 66 90" stroke="#c8552e" stroke-width="2" fill="none"/>
    <rect x="42" y="31" width="16" height="7" rx="2" fill="#3a2a18"/>
    <rect x="43" y="94" width="14" height="6" rx="2" fill="#3a2a18"/>
    <path d="M50 108 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1 Z" fill="#ffd166"/>
  </svg>`;
}
