// Lantern Duel card catalogue: four suits, paper-lantern spirits and festival tricks.
// Every card is defined once here; decks are built from this list in state.js.

export const SUITS = {
  ember: { name: 'Ember', color: '#ff7a45', deep: '#8f2d16', bonus: 'deal 1 to the rival keeper' },
  tide: { name: 'Tide', color: '#4fc3e8', deep: '#14506e', bonus: 'draw a card' },
  grove: { name: 'Grove', color: '#7ed491', deep: '#1d5c34', bonus: 'gain 3 shield' },
  star: { name: 'Star', color: '#ffd166', deep: '#8a5a12', bonus: 'gain 1 ember' },
};

// kind: 'spirit' stays on the table and fights; 'trick' resolves at once.
// target: 'enemy' | 'ally' | 'none'  (a keeper or a spirit may be chosen)
// kw: swift (attacks at once), bulwark (must be attacked first),
//     ward (ignores the first damage), thorns N, drain (heals its keeper)
export const CARDS = [
  // ---- Ember: direct fire, thorns, tempo ----
  { id: 'cinder-fox', name: 'Cinder Fox', cost: 1, suit: 'ember', kind: 'spirit', atk: 2, hp: 1, kw: ['swift'], art: 'fox', text: 'Swift. A spark with ears.' },
  { id: 'ash-moth', name: 'Ash Moth', cost: 2, suit: 'ember', kind: 'spirit', atk: 2, hp: 3, kw: ['thorns 1'], art: 'moth', text: 'Thorns 1. Its wings are warm.' },
  { id: 'kiln-bear', name: 'Kiln Bear', cost: 4, suit: 'ember', kind: 'spirit', atk: 4, hp: 5, kw: ['bulwark'], art: 'bear', text: 'Bulwark. Fired clay, still glowing.' },
  { id: 'flare-dancer', name: 'Flare Dancer', cost: 3, suit: 'ember', kind: 'spirit', atk: 4, hp: 2, kw: ['swift'], art: 'crane', text: 'Swift. She dances on the wick.' },
  { id: 'ember-rain', name: 'Ember Rain', cost: 3, suit: 'ember', kind: 'trick', target: 'none', art: 'rain', text: 'Deal 2 damage to every rival spirit.', effect: { kind: 'sweep', amount: 2 } },
  { id: 'spark-lance', name: 'Spark Lance', cost: 2, suit: 'ember', kind: 'trick', target: 'enemy', art: 'lance', text: 'Deal 3 damage.', effect: { kind: 'damage', amount: 3 } },
  { id: 'grand-pyrelight', name: 'Grand Pyrelight', cost: 6, suit: 'ember', kind: 'spirit', atk: 7, hp: 6, kw: ['thorns 2'], art: 'stag', text: 'Thorns 2. The festival itself, walking.', battlecry: { kind: 'damageHero', amount: 2, note: 'scorches the rival keeper for 2' } },

  // ---- Tide: draw, freeze, ward ----
  { id: 'pond-frog', name: 'Pond Frog', cost: 1, suit: 'tide', kind: 'spirit', atk: 1, hp: 3, kw: ['ward'], art: 'frog', text: 'Ward. Unbothered by splashes.' },
  { id: 'koi-lantern', name: 'Koi Lantern', cost: 2, suit: 'tide', kind: 'spirit', atk: 2, hp: 2, kw: [], art: 'koi', text: 'When lit, draw a card.', battlecry: { kind: 'draw', amount: 1, note: 'draws a card' } },
  { id: 'mist-heron', name: 'Mist Heron', cost: 3, suit: 'tide', kind: 'spirit', atk: 3, hp: 4, kw: ['ward'], art: 'heron', text: 'Ward. It stands where the river bends.' },
  { id: 'deep-whale', name: 'Deep Whale', cost: 5, suit: 'tide', kind: 'spirit', atk: 5, hp: 8, kw: ['bulwark'], art: 'whale', text: 'Bulwark. A slow tide with a heartbeat.' },
  { id: 'still-water', name: 'Still Water', cost: 2, suit: 'tide', kind: 'trick', target: 'enemy', art: 'wave', text: 'Freeze a spirit and deal 1 damage to it. Frozen spirits skip an attack.', effect: { kind: 'freeze', amount: 1 } },
  { id: 'moonlit-current', name: 'Moonlit Current', cost: 3, suit: 'tide', kind: 'trick', target: 'none', art: 'current', text: 'Draw 2 cards.', effect: { kind: 'draw', amount: 2 } },
  { id: 'tide-mirror', name: 'Tide Mirror', cost: 4, suit: 'tide', kind: 'trick', target: 'ally', art: 'mirror', text: 'Give a spirit +2/+3 and Ward.', effect: { kind: 'buff', atk: 2, hp: 3, kw: 'ward' } },

  // ---- Grove: shield, healing, sturdy bodies ----
  { id: 'moss-turtle', name: 'Moss Turtle', cost: 2, suit: 'grove', kind: 'spirit', atk: 1, hp: 5, kw: ['bulwark'], art: 'turtle', text: 'Bulwark. Older than the festival.' },
  { id: 'seed-sprite', name: 'Seed Sprite', cost: 1, suit: 'grove', kind: 'spirit', atk: 1, hp: 1, kw: [], art: 'sprite', text: 'When lit, gain 3 shield.', battlecry: { kind: 'shield', amount: 3, note: 'gains 3 shield' } },
  { id: 'briar-stag', name: 'Briar Stag', cost: 4, suit: 'grove', kind: 'spirit', atk: 5, hp: 4, kw: ['thorns 1'], art: 'stag', text: 'Thorns 1. Antlers full of lanterns.' },
  { id: 'old-willow', name: 'Old Willow', cost: 5, suit: 'grove', kind: 'spirit', atk: 3, hp: 9, kw: ['bulwark', 'drain'], art: 'willow', text: 'Bulwark, Drain. Its shade mends you.' },
  { id: 'lantern-salve', name: 'Lantern Salve', cost: 2, suit: 'grove', kind: 'trick', target: 'ally', art: 'salve', text: 'Restore 5 health to a keeper or spirit.', effect: { kind: 'heal', amount: 5 } },
  { id: 'paper-armor', name: 'Paper Armor', cost: 1, suit: 'grove', kind: 'trick', target: 'ally', art: 'armor', text: 'Give a spirit +0/+4 and Bulwark.', effect: { kind: 'buff', atk: 0, hp: 4, kw: 'bulwark' } },
  { id: 'first-bloom', name: 'First Bloom', cost: 4, suit: 'grove', kind: 'trick', target: 'none', art: 'bloom', text: 'Gain 6 shield and restore 3 health.', effect: { kind: 'mend', shield: 6, heal: 3 } },

  // ---- Star: embers, drain, big finishers ----
  { id: 'wish-cat', name: 'Wish Cat', cost: 2, suit: 'star', kind: 'spirit', atk: 3, hp: 2, kw: ['drain'], art: 'cat', text: 'Drain. It collects wishes and warmth.' },
  { id: 'comet-owl', name: 'Comet Owl', cost: 3, suit: 'star', kind: 'spirit', atk: 3, hp: 3, kw: ['swift'], art: 'owl', text: 'Swift. It arrives before its light.' },
  { id: 'night-dragonfly', name: 'Night Dragonfly', cost: 2, suit: 'star', kind: 'spirit', atk: 2, hp: 2, kw: ['swift', 'ward'], art: 'dragonfly', text: 'Swift, Ward. Hard to swat, harder to dim.' },
  { id: 'ninth-flame', name: 'The Ninth Flame', cost: 7, suit: 'star', kind: 'spirit', atk: 8, hp: 7, kw: ['drain', 'ward'], art: 'flame', text: 'Drain, Ward. Nine flames lit; the last one watches.' },
  { id: 'borrowed-light', name: 'Borrowed Light', cost: 0, suit: 'star', kind: 'trick', target: 'none', art: 'borrow', text: 'Gain 2 embers this turn.', effect: { kind: 'ember', amount: 2 } },
  { id: 'falling-star', name: 'Falling Star', cost: 4, suit: 'star', kind: 'trick', target: 'enemy', art: 'falling', text: 'Deal 5 damage.', effect: { kind: 'damage', amount: 5 } },
  { id: 'constellation', name: 'Constellation', cost: 5, suit: 'star', kind: 'trick', target: 'none', art: 'stars', text: 'Give every friendly spirit +2/+2.', effect: { kind: 'rally', atk: 2, hp: 2 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A 30-card festival deck: two copies of the commons, one of each legend.
export function deckList() {
  const ids = [];
  for (const card of CARDS) {
    ids.push(card.id);
    if (card.cost <= 4) ids.push(card.id);
  }
  return ids.slice(0, 30);
}
