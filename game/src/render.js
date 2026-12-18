// Lantern Duel renderer: turns match state into the festival table.
// Pure string building; main.js owns input, timing and sound.

import { CARD_BY_ID, SUITS } from './cards.js';
import { cardArt, cardBack, keeperPortrait, suitIcon } from './art.js';
import { rivalIntent } from './ai.js';

function keywordChips(kw) {
  return kw.map((k) => `<span class="chip">${k.replace('thorns', 'Thorns')}</span>`).join('');
}

function healthBar(keeper) {
  const pct = Math.max(0, Math.min(100, (keeper.health / keeper.maxHealth) * 100));
  return `<div class="hp-wrap"><div class="hp-fill" style="width:${pct}%"></div>
    <span class="hp-text">♥ ${keeper.health} / ${keeper.maxHealth}</span></div>`;
}

function emberPips(keeper) {
  let pips = '';
  for (let i = 0; i < Math.max(keeper.maxEmbers, keeper.embers); i++) {
    pips += `<span class="pip ${i < keeper.embers ? 'lit' : ''}"></span>`;
  }
  return `<div class="embers" title="Embers"><span class="ember-num">${keeper.embers}/${keeper.maxEmbers}</span>${pips}</div>`;
}

function heroBar(state, side, ui) {
  const keeper = state[side];
  const targetable = ui.targeting && (
    (ui.targeting.target === 'enemy' && side === 'rival') ||
    (ui.targeting.target === 'ally' && side === 'player'));
  const attackable = ui.selectedAttacker && side === 'rival' && ui.keeperAttackable;
  const cls = ['hero', side, targetable || attackable ? 'targetable' : '',
    state.active === side && state.phase !== 'over' ? 'active-turn' : ''].join(' ');
  return `<section class="${cls}" data-action="keeper" data-side="${side}">
    <div class="portrait-wrap">${keeperPortrait(side)}</div>
    <div class="hero-info">
      <div class="hero-name">${keeper.name} <span class="hero-title">${keeper.title}</span></div>
      ${healthBar(keeper)}
    </div>
    <div class="hero-stats">
      ${keeper.shield > 0 ? `<span class="shield-badge">⛨ ${keeper.shield}</span>` : ''}
      ${emberPips(keeper)}
      <span class="pile">Deck ${keeper.deck.length}</span>
      <span class="pile">Discard ${keeper.discard.length}</span>
    </div>
  </section>`;
}

function spiritCard(state, spirit, ui) {
  const card = CARD_BY_ID[spirit.cardId];
  const mine = spirit.owner === 'player';
  const selected = ui.selectedAttacker === spirit.uid;
  const targetable = ui.targeting && (
    (ui.targeting.target === 'enemy' && !mine) || (ui.targeting.target === 'ally' && mine));
  const attackTarget = ui.selectedAttacker && !mine && ui.attackableUids.includes(spirit.uid);
  const cls = ['spirit', `suit-${card.suit}`, mine ? 'mine' : 'theirs',
    spirit.ready && mine && state.phase === 'play' ? 'ready' : '',
    selected ? 'selected' : '', targetable || attackTarget ? 'targetable' : '',
    spirit.justPlayed ? 'just-played' : '', spirit.frozen ? 'frozen' : '',
    spirit.wardUp ? 'warded' : ''].join(' ');
  return `<article class="${cls}" data-action="spirit" data-uid="${spirit.uid}" data-side="${spirit.owner}"
      title="${card.name} — ${card.text}">
    <div class="spirit-art">${cardArt(card)}</div>
    <div class="spirit-name">${card.name}</div>
    <div class="spirit-kw">${keywordChips(spirit.kw)}${spirit.frozen ? '<span class="chip ice">Frozen</span>' : ''}</div>
    <span class="stat atk" title="Attack">⚔ ${spirit.atk}</span>
    <span class="stat hp ${spirit.hp < spirit.maxHp ? 'hurt' : ''}" title="Health">♥ ${spirit.hp}</span>
    ${suitIcon(card.suit, 20)}
  </article>`;
}

function boardRow(state, side, ui) {
  const keeper = state[side];
  const empty = Array.from({ length: 4 - keeper.board.length },
    () => '<div class="slot-empty"></div>').join('');
  return `<section class="board ${side}-board" aria-label="${keeper.name} spirits">
    ${keeper.board.map((s) => spiritCard(state, s, ui)).join('')}${empty}
  </section>`;
}

function rivalHand(state) {
  const backs = state.rival.hand.map((_, i) =>
    `<div class="back-card" style="--i:${i}">${cardBack()}</div>`).join('');
  return `<div class="rival-hand" aria-label="Rival hand, ${state.rival.hand.length} cards">${backs}
    <span class="hand-count">${state.rival.hand.length} cards</span></div>`;
}

export function handCard(cardId, index, state, ui) {
  const card = CARD_BY_ID[cardId];
  const affordable = card.cost <= state.player.embers && state.phase === 'play';
  const cls = ['card', `suit-${card.suit}`, affordable ? 'affordable' : 'dimmed',
    ui.selectedHand === index ? 'selected' : ''].join(' ');
  const stats = card.kind === 'spirit'
    ? `<span class="stat atk">⚔ ${card.atk}</span><span class="stat hp">♥ ${card.hp}</span>`
    : `<span class="kind-tag">${card.target === 'none' ? 'Trick' : 'Trick · target'}</span>`;
  return `<article class="${cls}" data-action="hand" data-index="${index}" tabindex="0"
      aria-label="${card.name}, cost ${card.cost}. ${card.text}">
    <span class="cost" title="Ember cost">${card.cost}</span>
    <span class="card-suit">${suitIcon(card.suit, 22)}</span>
    <div class="card-name">${card.name}</div>
    <div class="card-art-wrap">${cardArt(card)}</div>
    <div class="card-text">${card.text}</div>
    <div class="card-foot">${stats}<span class="suit-word">${SUITS[card.suit].name}</span></div>
    <span class="key-badge">${index + 1}</span>
  </article>`;
}

function resonanceTracker(state) {
  const rows = Object.entries(SUITS).map(([suit, info]) => {
    const played = state.player.suitsThisTurn[suit] || 0;
    const done = state.player.resonated[suit];
    return `<div class="res-row ${done ? 'done' : played === 1 ? 'primed' : ''}">
      ${suitIcon(suit, 18)}<span class="res-name">${info.name}</span>
      <span class="res-pips">${'●'.repeat(Math.min(2, played))}${'○'.repeat(Math.max(0, 2 - played))}</span>
      <span class="res-bonus">${info.bonus}</span></div>`;
  }).join('');
  return `<div class="panel resonance"><h3>Resonance — pair a suit</h3>${rows}</div>`;
}

function logPanel(state) {
  const lines = state.log.slice(-7).map((entry) =>
    `<div class="log-line ${entry.tone}">${entry.text}</div>`).join('');
  return `<div class="panel log"><h3>Festival log</h3>${lines || '<div class="log-line dim">The lanterns are lit.</div>'}</div>`;
}

function rail(state, ui) {
  const turnLabel = state.phase === 'over' ? 'Duel over'
    : state.phase === 'rival' ? 'Sable is playing…'
    : `Your turn · Round ${state.turn}`;
  return `<aside class="rail">
    <div class="rail-title">🏮 Lantern Duel</div>
    <div class="turn-banner ${state.phase}">${turnLabel}</div>
    <div class="intent">${rivalIntent(state)}</div>
    ${resonanceTracker(state)}
    ${logPanel(state)}
    <div class="rail-buttons">
      <button class="btn primary big" data-action="end-turn" ${state.phase !== 'play' ? 'disabled' : ''}>End turn <kbd>E</kbd></button>
      <button class="btn" data-action="help">How to play <kbd>H</kbd></button>
      <button class="btn" data-action="sound">${ui.muted ? 'Sound off' : 'Sound on'} <kbd>M</kbd></button>
    </div>
    <div class="keys-hint">Click or press <b>1–8</b> to play a card · click a glowing spirit, then its target · <b>Esc</b> cancels</div>
  </aside>`;
}

function titleScreen(state, ui) {
  const sample = ['cinder-fox', 'ninth-flame', 'mist-heron'];
  const fakeState = { ...state, phase: 'play', player: { ...state.player, embers: 9 } };
  const fan = sample.map((id, i) => handCard(id, i, fakeState, { selectedHand: -1 })).join('');
  const diff = [['story', 'Story', 'Sable at 26 ♥, playful'], ['duel', 'Duel', 'An even 30 ♥ match'], ['master', 'Master', 'Sable at 34 ♥ with shield']]
    .map(([id, label, note]) => `<button class="btn diff ${ui.difficulty === id ? 'chosen' : ''}" data-action="difficulty" data-id="${id}">
      <b>${label}</b><span>${note}</span></button>`).join('');
  return `<div class="overlay title-overlay">
    <div class="lantern-row">${'🏮'.repeat(7)}</div>
    <h1 class="game-title">Lantern Duel</h1>
    <p class="subtitle">Festival of the Nine Flames — a card duel of paper spirits, ember costs and suit resonance.</p>
    <div class="title-fan">${fan}</div>
    <div class="diff-row">${diff}</div>
    <button class="btn primary huge" data-action="start">Light the first lantern ▶</button>
    <button class="btn ghost" data-action="help">How to play</button>
    <p class="title-foot">Mouse + keyboard · 1–8 play cards · E ends the turn · outlast Mothkeeper Sable</p>
  </div>`;
}

function endScreen(state) {
  const won = state.winner === 'player';
  const draw = state.winner === 'draw';
  const heading = draw ? 'Both lanterns gutter out' : won ? '🏆 Victory — the Ninth Flame is yours!' : '🌑 Defeat — your lantern goes dark';
  const line = draw ? 'A festival draw. The moths applaud both keepers.'
    : won ? 'Sable bows beneath a sky full of lanterns. The festival is yours.'
    : 'Sable gathers your light into her sleeve. Relight and try a new pairing.';
  return `<div class="overlay end-overlay ${won ? 'won' : 'lost'}">
    <div class="end-lanterns">${won ? '🏮✨🏮✨🏮' : '🌙 · 🌙 · 🌙'}</div>
    <h1 class="end-title">${heading}</h1>
    <p class="subtitle">${line}</p>
    <div class="end-stats">
      <div><b>${state.stats.turns}</b><span>rounds</span></div>
      <div><b>${state.stats.played}</b><span>cards played</span></div>
      <div><b>${state.stats.spiritsLit}</b><span>spirits lit</span></div>
      <div><b>${state.stats.damageDealt}</b><span>damage dealt</span></div>
      <div><b>${Math.max(0, state.player.health)} ♥</b><span>your health</span></div>
      <div><b>${Math.max(0, state.rival.health)} ♥</b><span>Sable's health</span></div>
    </div>
    <button class="btn primary huge" data-action="start">Play again <kbd>R</kbd></button>
    <button class="btn ghost" data-action="to-title">Back to title</button>
  </div>`;
}

function helpScreen() {
  return `<div class="overlay help-overlay">
    <div class="help-card">
      <h2>How to play Lantern Duel</h2>
      <div class="help-grid">
        <section><h3>Goal</h3><p>Bring Mothkeeper Sable from 30 ♥ to zero before she dims you. Shield absorbs damage first.</p></section>
        <section><h3>Embers</h3><p>Each round your ember pool grows (3 → 8) and refills. The number in a card's corner is its cost. You draw a card each turn.</p></section>
        <section><h3>Spirits fight</h3><p>Spirits stay on the table (max 4). Click a glowing spirit, then a target. They trade damage: ⚔ attack against ♥ health. New spirits wait a round unless <b>Swift</b>.</p></section>
        <section><h3>Keywords</h3><p><b>Bulwark</b> must be attacked first · <b>Ward</b> ignores the first damage · <b>Thorns</b> bites attackers · <b>Drain</b> heals your keeper · <b>Frozen</b> skips an attack.</p></section>
        <section><h3>Resonance</h3><p>Play two cards of one suit in a turn for a bonus: Ember burns, Tide draws, Grove shields, Star refunds an ember. Plan pairs!</p></section>
        <section><h3>Controls</h3><p>Mouse, or keys <b>1–8</b> for hand cards, <b>Enter</b> to confirm a target, <b>E</b> end turn, <b>H</b> help, <b>M</b> sound, <b>Esc</b> cancel.</p></section>
      </div>
      <button class="btn primary big" data-action="close-help">Back to the festival</button>
    </div>
  </div>`;
}

export function renderApp(state, ui) {
  const hand = state.player.hand.map((id, i) => handCard(id, i, state, ui)).join('');
  const targetingBanner = ui.targeting
    ? `<div class="target-banner">Choose a ${ui.targeting.target === 'enemy' ? 'rival spirit or Sable' : 'friendly spirit or yourself'} for <b>${CARD_BY_ID[ui.targeting.cardId].name}</b> — Esc to cancel</div>`
    : ui.selectedAttacker
      ? '<div class="target-banner">Choose who to strike — Esc to cancel</div>'
      : ui.message
        ? `<div class="target-banner message">${ui.message}</div>`
        : '<div class="target-banner idle">Play cards, pair suits for resonance, then strike.</div>';

  return `
  <div class="stage">
    <main class="table">
      <div class="rival-top">${heroBar(state, 'rival', ui)}${rivalHand(state)}</div>
      ${boardRow(state, 'rival', ui)}
      <div class="table-divider"><span>✦ Round ${state.turn} ✦</span></div>
      ${boardRow(state, 'player', ui)}
      ${targetingBanner}
      <section class="hand" aria-label="Your hand">${hand || '<div class="hand-empty">Your hand is empty — end the turn to draw.</div>'}</section>
      ${heroBar(state, 'player', ui)}
    </main>
    ${rail(state, ui)}
  </div>
  ${ui.screen === 'title' ? titleScreen(state, ui) : ''}
  ${state.phase === 'over' && ui.screen === 'play' ? endScreen(state) : ''}
  ${ui.helpOpen ? helpScreen() : ''}
  <div class="floaters" aria-hidden="true"></div>`;
}
