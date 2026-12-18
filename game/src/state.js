// Lantern Duel rules engine: match state, turns, combat, resonance and effects.
// Pure game logic with no DOM access, so the AI and the renderer share one truth.

import { CARD_BY_ID, SUITS, deckList } from './cards.js';

export const MAX_BOARD = 4;
export const MAX_HAND = 8;
export const START_HEALTH = 30;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffled(ids, rng) {
  const pile = [...ids];
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

let uidCounter = 1;
export function freshSpirit(cardId, owner) {
  const card = CARD_BY_ID[cardId];
  return {
    uid: uidCounter++,
    cardId,
    owner,
    atk: card.atk,
    hp: card.hp,
    maxHp: card.hp,
    kw: [...card.kw],
    ready: card.kw.includes('swift'),
    frozen: false,
    wardUp: card.kw.includes('ward'),
    justPlayed: true,
  };
}

function makeKeeper(name, title, health) {
  return {
    name,
    title,
    health,
    maxHealth: health,
    shield: 0,
    embers: 0,
    maxEmbers: 0,
    deck: [],
    hand: [],
    board: [],
    discard: [],
    fatigue: 0,
    suitsThisTurn: {},
    resonated: {},
  };
}

export function newMatch({ seed = 1, difficulty = 'duel' } = {}) {
  const rng = makeRng(seed);
  const rivalHealth = difficulty === 'story' ? 26 : difficulty === 'master' ? 34 : START_HEALTH;
  const state = {
    rng,
    difficulty,
    turn: 1,
    active: 'player',
    phase: 'title', // title | play | rival | over
    winner: null,
    log: [],
    stats: { played: 0, damageDealt: 0, spiritsLit: 0, turns: 1 },
    player: makeKeeper('You', 'Keeper of the Ninth Lantern', START_HEALTH),
    rival: makeKeeper('Mothkeeper Sable', 'Keeper of the Dim Shore', rivalHealth),
  };
  state.player.deck = shuffled(deckList(), rng);
  state.rival.deck = shuffled(deckList(), rng);
  if (difficulty === 'master') state.rival.shield = 4;
  drawCards(state, 'player', 4);
  drawCards(state, 'rival', 4);
  return state;
}

export function keeperOf(state, side) {
  return state[side];
}

export function otherSide(side) {
  return side === 'player' ? 'rival' : 'player';
}

export function say(state, text, tone = '') {
  state.log.push({ text, tone });
  if (state.log.length > 40) state.log.shift();
}

export function drawCards(state, side, count) {
  const keeper = state[side];
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (keeper.deck.length === 0) {
      keeper.fatigue += 1;
      hurtKeeper(state, side, keeper.fatigue, 'the dark');
      say(state, `${keeper.name} reaches into an empty deck and takes ${keeper.fatigue} fatigue.`, 'bad');
      continue;
    }
    const id = keeper.deck.pop();
    if (keeper.hand.length >= MAX_HAND) {
      keeper.discard.push(id);
      say(state, `${keeper.name}'s hand is full; ${CARD_BY_ID[id].name} drifts away.`, 'dim');
    } else {
      keeper.hand.push(id);
      drawn.push(id);
    }
  }
  return drawn;
}

export function startTurn(state, side) {
  const keeper = state[side];
  state.active = side;
  keeper.maxEmbers = keeper.maxEmbers === 0 ? 3 : Math.min(8, keeper.maxEmbers + 1);
  keeper.embers = keeper.maxEmbers;
  keeper.suitsThisTurn = {};
  keeper.resonated = {};
  for (const spirit of keeper.board) {
    spirit.justPlayed = false;
    if (spirit.frozen) {
      spirit.frozen = false;
      spirit.ready = false;
    } else {
      spirit.ready = true;
    }
  }
  drawCards(state, side, 1);
}

export function canAfford(state, side, cardId) {
  return CARD_BY_ID[cardId].cost <= state[side].embers;
}

export function legalAttackTargets(state, side) {
  const defenders = state[otherSide(side)].board;
  const bulwarks = defenders.filter((s) => s.kw.includes('bulwark'));
  if (bulwarks.length > 0) return { spirits: bulwarks, keeper: false };
  return { spirits: defenders, keeper: true };
}

function checkWinner(state) {
  if (state.phase === 'over') return;
  if (state.rival.health <= 0 && state.player.health <= 0) {
    state.phase = 'over';
    state.winner = 'draw';
  } else if (state.rival.health <= 0) {
    state.phase = 'over';
    state.winner = 'player';
  } else if (state.player.health <= 0) {
    state.phase = 'over';
    state.winner = 'rival';
  }
}

export function hurtKeeper(state, side, amount, source = '') {
  const keeper = state[side];
  let left = amount;
  if (keeper.shield > 0) {
    const absorbed = Math.min(keeper.shield, left);
    keeper.shield -= absorbed;
    left -= absorbed;
  }
  keeper.health -= left;
  if (side === 'rival') state.stats.damageDealt += amount;
  checkWinner(state);
  return left;
}

export function healKeeper(state, side, amount) {
  const keeper = state[side];
  const before = keeper.health;
  keeper.health = Math.min(keeper.maxHealth, keeper.health + amount);
  return keeper.health - before;
}

export function hurtSpirit(state, spirit, amount) {
  if (amount <= 0) return 0;
  if (spirit.wardUp) {
    spirit.wardUp = false;
    say(state, `${CARD_BY_ID[spirit.cardId].name}'s ward shatters and swallows the blow.`, 'dim');
    return 0;
  }
  spirit.hp -= amount;
  return amount;
}

export function sweepDead(state) {
  for (const side of ['player', 'rival']) {
    const keeper = state[side];
    const dead = keeper.board.filter((s) => s.hp <= 0);
    for (const spirit of dead) {
      say(state, `${CARD_BY_ID[spirit.cardId].name} gutters out.`, spirit.owner === 'player' ? 'bad' : 'good');
      keeper.discard.push(spirit.cardId);
    }
    keeper.board = keeper.board.filter((s) => s.hp > 0);
  }
  checkWinner(state);
}

function applyEffect(state, side, effect, target) {
  // target: { type: 'keeper'|'spirit', side, uid? } or null
  const foe = otherSide(side);
  const keeper = state[side];
  const findSpirit = (t) => state[t.side].board.find((s) => s.uid === t.uid);
  switch (effect.kind) {
    case 'damage': {
      if (!target) break;
      if (target.type === 'keeper') hurtKeeper(state, target.side, effect.amount);
      else { const s = findSpirit(target); if (s) hurtSpirit(state, s, effect.amount); }
      break;
    }
    case 'damageHero':
      hurtKeeper(state, foe, effect.amount);
      break;
    case 'sweep':
      for (const s of [...state[foe].board]) hurtSpirit(state, s, effect.amount);
      break;
    case 'freeze': {
      const s = target && findSpirit(target);
      if (s) { s.frozen = true; s.ready = false; hurtSpirit(state, s, effect.amount); }
      break;
    }
    case 'draw':
      drawCards(state, side, effect.amount);
      break;
    case 'shield':
      keeper.shield += effect.amount;
      break;
    case 'ember':
      keeper.embers += effect.amount;
      break;
    case 'heal': {
      if (!target) break;
      if (target.type === 'keeper') healKeeper(state, target.side, effect.amount);
      else { const s = findSpirit(target); if (s) s.hp = Math.min(s.maxHp, s.hp + effect.amount); }
      break;
    }
    case 'mend':
      keeper.shield += effect.shield;
      healKeeper(state, side, effect.heal);
      break;
    case 'buff': {
      const s = target && findSpirit(target);
      if (s) {
        s.atk += effect.atk;
        s.hp += effect.hp;
        s.maxHp += effect.hp;
        if (effect.kw && !s.kw.includes(effect.kw)) s.kw.push(effect.kw);
        if (effect.kw === 'ward') s.wardUp = true;
      }
      break;
    }
    case 'rally':
      for (const s of keeper.board) {
        s.atk += effect.atk;
        s.hp += effect.hp;
        s.maxHp += effect.hp;
      }
      break;
    default:
      break;
  }
  sweepDead(state);
}

function triggerResonance(state, side, suit) {
  const keeper = state[side];
  keeper.suitsThisTurn[suit] = (keeper.suitsThisTurn[suit] || 0) + 1;
  if (keeper.suitsThisTurn[suit] < 2 || keeper.resonated[suit]) return false;
  keeper.resonated[suit] = true;
  const foe = otherSide(side);
  say(state, `${SUITS[suit].name} resonance! ${keeper.name} will ${SUITS[suit].bonus}.`, 'resonance');
  if (suit === 'ember') hurtKeeper(state, foe, 1);
  if (suit === 'tide') drawCards(state, side, 1);
  if (suit === 'grove') keeper.shield += 3;
  if (suit === 'star') keeper.embers += 1;
  checkWinner(state);
  return true;
}

// Play hand[index] for `side`. Returns { ok, reason, resonated }.
export function playCard(state, side, index, target = null) {
  const keeper = state[side];
  const cardId = keeper.hand[index];
  if (!cardId) return { ok: false, reason: 'No such card.' };
  const card = CARD_BY_ID[cardId];
  if (card.cost > keeper.embers) return { ok: false, reason: 'Not enough embers.' };
  if (card.kind === 'spirit' && keeper.board.length >= MAX_BOARD) {
    return { ok: false, reason: 'The table is full (4 spirits).' };
  }
  keeper.hand.splice(index, 1);
  keeper.embers -= card.cost;
  if (side === 'player') state.stats.played += 1;

  if (card.kind === 'spirit') {
    const spirit = freshSpirit(cardId, side);
    keeper.board.push(spirit);
    if (side === 'player') state.stats.spiritsLit += 1;
    say(state, `${keeper.name} lights ${card.name} (${card.atk}/${card.hp}).`);
    if (card.battlecry) {
      applyEffect(state, side, card.battlecry, null);
      say(state, `${card.name} ${card.battlecry.note}.`, 'dim');
    }
  } else {
    say(state, `${keeper.name} plays ${card.name}. ${card.text}`);
    applyEffect(state, side, card.effect, target);
    keeper.discard.push(cardId);
  }
  const resonated = triggerResonance(state, side, card.suit);
  sweepDead(state);
  return { ok: true, resonated, card };
}

// Attack with a spirit. target: { type:'keeper' } or { type:'spirit', uid }
export function attackWith(state, side, uid, target) {
  const keeper = state[side];
  const foe = otherSide(side);
  const attacker = keeper.board.find((s) => s.uid === uid);
  if (!attacker || !attacker.ready) return { ok: false, reason: 'That spirit cannot attack yet.' };
  const legal = legalAttackTargets(state, side);
  const atkName = CARD_BY_ID[attacker.cardId].name;

  if (target.type === 'keeper') {
    if (!legal.keeper) return { ok: false, reason: 'A Bulwark spirit blocks the way.' };
    attacker.ready = false;
    hurtKeeper(state, foe, attacker.atk);
    say(state, `${atkName} strikes ${state[foe].name} for ${attacker.atk}.`, side === 'player' ? 'good' : 'bad');
    if (attacker.kw.includes('drain')) healKeeper(state, side, attacker.atk);
  } else {
    const defender = state[foe].board.find((s) => s.uid === target.uid);
    if (!defender) return { ok: false, reason: 'No such spirit.' };
    if (!legal.spirits.includes(defender)) return { ok: false, reason: 'A Bulwark spirit blocks the way.' };
    attacker.ready = false;
    const defName = CARD_BY_ID[defender.cardId].name;
    const dealt = hurtSpirit(state, defender, attacker.atk);
    const taken = hurtSpirit(state, attacker, defender.atk);
    say(state, `${atkName} (${attacker.atk}) trades blows with ${defName} (${defender.atk}).`);
    if (attacker.kw.includes('drain') && dealt > 0) healKeeper(state, side, dealt);
    const thorns = defender.kw.find((k) => k.startsWith('thorns'));
    if (thorns && attacker.hp > 0) hurtSpirit(state, attacker, Number(thorns.split(' ')[1] || 1));
    void taken;
  }
  sweepDead(state);
  return { ok: true };
}

export function endTurn(state, side) {
  const next = otherSide(side);
  if (next === 'player') {
    state.turn += 1;
    state.stats.turns = state.turn;
  }
  startTurn(state, next);
  return next;
}
