// The Mothkeeper: a readable rival who values trades, protects a lead,
// hunts for lethal, and pairs suits to trigger resonance on purpose.

import { CARD_BY_ID } from './cards.js';
import { MAX_BOARD, legalAttackTargets } from './state.js';

function spiritValue(spirit) {
  let value = spirit.atk * 1.15 + spirit.hp;
  if (spirit.kw.includes('bulwark')) value += 1.6;
  if (spirit.kw.includes('ward') && spirit.wardUp) value += 1.2;
  if (spirit.kw.includes('drain')) value += 1.1;
  if (spirit.kw.some((k) => k.startsWith('thorns'))) value += 0.8;
  if (spirit.ready) value += 0.7;
  return value;
}

function cardValue(state, card) {
  const rival = state.rival;
  const player = state.player;
  if (card.kind === 'spirit') {
    if (rival.board.length >= MAX_BOARD) return -Infinity;
    let value = card.atk * 1.15 + card.hp + card.kw.length * 0.9;
    if (card.battlecry) value += 1.4;
    if (card.kw.includes('bulwark') && rival.health <= 12) value += 2.2;
    if (card.kw.includes('swift') && player.health <= card.atk + 2) value += 3;
    return value - card.cost * 0.55;
  }
  const effect = card.effect;
  switch (effect.kind) {
    case 'damage':
      return effect.amount >= player.health ? 99 : effect.amount * 1.5 - card.cost * 0.4;
    case 'sweep': {
      const hits = player.board.filter((s) => s.hp <= effect.amount && !s.wardUp).length;
      return player.board.length === 0 ? -Infinity : hits * 3 + player.board.length - card.cost * 0.4;
    }
    case 'draw':
      return rival.hand.length >= 7 ? 0.5 : 3.4 - card.cost * 0.3;
    case 'ember':
      return rival.hand.some((id) => CARD_BY_ID[id].cost > rival.embers) ? 2.6 : 0.4;
    case 'freeze':
      return player.board.length === 0 ? -Infinity : 3.2;
    case 'heal':
      return rival.health <= rival.maxHealth - 5 ? 3 : 0.6;
    case 'mend':
      return rival.health <= 16 ? 4.4 : 1.8;
    case 'buff':
      return rival.board.length === 0 ? -Infinity : 3.6;
    case 'rally':
      return rival.board.length < 2 ? 0.8 : rival.board.length * 2.1;
    default:
      return 1;
  }
}

function bestTargetFor(state, card) {
  const player = state.player;
  const rival = state.rival;
  if (card.target === 'enemy') {
    const effect = card.effect;
    if (effect.kind === 'damage' && effect.amount >= player.health + player.shield) {
      return { type: 'keeper', side: 'player' };
    }
    const killable = player.board
      .filter((s) => !s.wardUp && s.hp <= (effect.amount || 0))
      .sort((a, b) => spiritValue(b) - spiritValue(a));
    if (killable.length > 0) return { type: 'spirit', side: 'player', uid: killable[0].uid };
    const biggest = [...player.board].sort((a, b) => spiritValue(b) - spiritValue(a))[0];
    if (biggest && (effect.kind === 'freeze' || biggest.atk >= 3)) {
      return { type: 'spirit', side: 'player', uid: biggest.uid };
    }
    if (effect.kind === 'freeze') return null;
    return { type: 'keeper', side: 'player' };
  }
  if (card.target === 'ally') {
    if (card.effect.kind === 'heal' && rival.health <= rival.maxHealth - 5) {
      return { type: 'keeper', side: 'rival' };
    }
    const hurt = [...rival.board].filter((s) => s.hp < s.maxHp)
      .sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp))[0];
    if (card.effect.kind === 'heal' && hurt) return { type: 'spirit', side: 'rival', uid: hurt.uid };
    const best = [...rival.board].sort((a, b) => spiritValue(b) - spiritValue(a))[0];
    if (best) return { type: 'spirit', side: 'rival', uid: best.uid };
    return card.effect.kind === 'heal' ? { type: 'keeper', side: 'rival' } : null;
  }
  return null;
}

// One decision at a time so the table can animate each step of the rival turn.
// Returns { type:'play', index, target } | { type:'attack', uid, target } | { type:'done' }
export function rivalDecision(state) {
  const rival = state.rival;
  const player = state.player;
  const smart = state.difficulty !== 'story';

  // Lethal check: ready spirits plus direct damage in hand.
  const readyDamage = rival.board.filter((s) => s.ready).reduce((sum, s) => sum + s.atk, 0);
  const handDamage = rival.hand
    .map((id) => CARD_BY_ID[id])
    .filter((c) => c.effect && c.effect.kind === 'damage' && c.cost <= rival.embers)
    .reduce((sum, c) => sum + c.effect.amount, 0);
  const goingForLethal = smart && readyDamage + handDamage >= player.health + player.shield
    && legalAttackTargets(state, 'rival').keeper;

  // Play the best affordable card, favouring a second card of a suit already played.
  let bestPlay = null;
  rival.hand.forEach((id, index) => {
    const card = CARD_BY_ID[id];
    if (card.cost > rival.embers) return;
    let value = cardValue(state, card);
    if (value === -Infinity) return;
    if (smart && rival.suitsThisTurn[card.suit] === 1 && !rival.resonated[card.suit]) value += 2.4;
    if (card.cost === rival.embers) value += 0.5; // spend the curve cleanly
    if (!smart) value += state.rng() * 2.2; // Story mode: charmingly erratic
    const target = bestTargetFor(state, card);
    if (card.target !== 'none' && card.kind === 'trick' && !target) return;
    if (!bestPlay || value > bestPlay.value) bestPlay = { index, target, value, card };
  });
  const wantToPlay = bestPlay && (bestPlay.value > 0.9 || goingForLethal);
  const attackers = rival.board.filter((s) => s.ready && s.atk > 0);

  // Attack first when a swift spirit would otherwise be swept, or for lethal.
  if (attackers.length > 0 && (goingForLethal || !wantToPlay)) {
    return chooseAttack(state, attackers, goingForLethal);
  }
  if (wantToPlay) return { type: 'play', index: bestPlay.index, target: bestPlay.target };
  if (attackers.length > 0) return chooseAttack(state, attackers, goingForLethal);
  return { type: 'done' };
}

function chooseAttack(state, attackers, goingForLethal) {
  const player = state.player;
  const legal = legalAttackTargets(state, 'rival');
  const attacker = [...attackers].sort((a, b) => b.atk - a.atk)[0];

  if (goingForLethal && legal.keeper) return { type: 'attack', uid: attacker.uid, target: { type: 'keeper' } };

  // Favourable trade: kill a spirit worth more than what we lose.
  let bestTrade = null;
  for (const defender of legal.spirits) {
    const kills = !defender.wardUp && attacker.atk >= defender.hp;
    const dies = !attacker.wardUp && defender.atk >= attacker.hp;
    let score = -Infinity;
    if (kills && !dies) score = spiritValue(defender) + 2;
    else if (kills && dies) score = spiritValue(defender) - spiritValue(attacker) + 1;
    else if (defender.kw.includes('bulwark')) score = 1.2; // must chew through it
    if (score > (bestTrade ? bestTrade.score : -Infinity)) bestTrade = { defender, score };
  }
  const behind = state.rival.health < player.health - 6;
  if (bestTrade && (bestTrade.score > 0.4 || !legal.keeper || behind)) {
    return { type: 'attack', uid: attacker.uid, target: { type: 'spirit', uid: bestTrade.defender.uid } };
  }
  if (legal.keeper) return { type: 'attack', uid: attacker.uid, target: { type: 'keeper' } };
  if (bestTrade) return { type: 'attack', uid: attacker.uid, target: { type: 'spirit', uid: bestTrade.defender.uid } };
  return { type: 'done' };
}

export function rivalIntent(state) {
  const rival = state.rival;
  const ready = rival.board.filter((s) => s.ready).reduce((sum, s) => sum + s.atk, 0);
  if (state.phase !== 'play') return '';
  if (ready >= state.player.health + state.player.shield && ready > 0) {
    return 'Sable is eyeing your lantern directly. Block or heal, now.';
  }
  if (rival.board.some((s) => s.kw.includes('bulwark'))) {
    return 'A Bulwark guards Sable. Tricks can still reach past it.';
  }
  if (rival.hand.length >= 6) return 'Sable holds a full hand. Expect a resonance pair.';
  if (state.player.board.length === 0) return 'Your table is empty. Light a spirit before Sable swings.';
  return 'Pair two cards of one suit in a turn to trigger its resonance.';
}
