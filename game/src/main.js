// Lantern Duel boot and input: mouse, keyboard, the rival's animated turn,
// sound cues, floating combat text and screenshot presets (?shot=...).

import { CARD_BY_ID } from './cards.js';
import {
  attackWith, canAfford, endTurn, freshSpirit, legalAttackTargets,
  newMatch, playCard, say, startTurn,
} from './state.js';
import { rivalDecision } from './ai.js';
import { renderApp } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const ui = {
  screen: 'title',
  difficulty: 'duel',
  helpOpen: false,
  muted: false,
  selectedHand: -1,
  selectedAttacker: null,
  targeting: null, // { index, cardId, target }
  message: '',
  attackableUids: [],
  keeperAttackable: false,
};

let state = newMatch({ seed: 20261218, difficulty: ui.difficulty });
let rivalToken = 0;

function refreshTargetHints() {
  if (ui.selectedAttacker) {
    const legal = legalAttackTargets(state, 'player');
    ui.attackableUids = legal.spirits.map((s) => s.uid);
    ui.keeperAttackable = legal.keeper;
  } else {
    ui.attackableUids = [];
    ui.keeperAttackable = false;
  }
}

function render() {
  refreshTargetHints();
  app.innerHTML = renderApp(state, ui);
}

function floater(text, cls = '', x = 50, y = 40) {
  const layer = app.querySelector('.floaters');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

function clearSelection() {
  ui.selectedHand = -1;
  ui.selectedAttacker = null;
  ui.targeting = null;
}

function flash(message) {
  ui.message = message;
  sfx.denied();
  render();
  setTimeout(() => { if (ui.message === message) { ui.message = ''; render(); } }, 2400);
}

function afterAction(before) {
  const rivalHurt = before.rivalHealth - state.rival.health;
  const playerHurt = before.playerHealth - state.player.health;
  if (rivalHurt > 0) floater(`-${rivalHurt} ♥`, '', 42, 12);
  if (playerHurt > 0) floater(`-${playerHurt} ♥`, '', 42, 82);
  if (state.phase === 'over') {
    if (state.winner === 'player') sfx.win(); else sfx.lose();
  }
}

function snapshot() {
  return { rivalHealth: state.rival.health, playerHealth: state.player.health };
}

function doPlay(index, target = null) {
  const before = snapshot();
  const result = playCard(state, 'player', index, target);
  if (!result.ok) { flash(result.reason); return false; }
  clearSelection();
  ui.message = '';
  sfx.play();
  if (result.resonated) {
    sfx.resonance();
    render();
    floater('Resonance!', 'info', 46, 46);
  }
  render();
  afterAction(before);
  return true;
}

function doAttack(uid, target) {
  const before = snapshot();
  const result = attackWith(state, 'player', uid, target);
  if (!result.ok) { flash(result.reason); return false; }
  clearSelection();
  sfx.attack();
  render();
  afterAction(before);
  return true;
}

function chooseHandCard(index) {
  if (state.phase !== 'play' || ui.screen !== 'play') return;
  const cardId = state.player.hand[index];
  if (!cardId) return;
  const card = CARD_BY_ID[cardId];
  if (!canAfford(state, 'player', cardId)) {
    flash(`${card.name} costs ${card.cost} embers — you have ${state.player.embers}.`);
    return;
  }
  if (card.kind === 'spirit' && state.player.board.length >= 4) {
    flash('The table holds 4 spirits at most. Trade one away first.');
    return;
  }
  sfx.select();
  if (card.kind === 'trick' && card.target !== 'none') {
    ui.selectedHand = index;
    ui.selectedAttacker = null;
    ui.targeting = { index, cardId, target: card.target };
    render();
    return;
  }
  doPlay(index);
}

function chooseSpirit(uid, side) {
  if (state.phase !== 'play' || ui.screen !== 'play') return;
  if (ui.targeting) {
    const wantSide = ui.targeting.target === 'enemy' ? 'rival' : 'player';
    if (side !== wantSide) { flash('That is not a valid target for this trick.'); return; }
    doPlay(ui.targeting.index, { type: 'spirit', side, uid });
    return;
  }
  if (side === 'player') {
    const spirit = state.player.board.find((s) => s.uid === uid);
    if (!spirit) return;
    if (!spirit.ready) {
      flash(spirit.frozen ? 'That spirit is frozen this round.' : 'That spirit is still gathering light.');
      return;
    }
    ui.selectedAttacker = ui.selectedAttacker === uid ? null : uid;
    ui.selectedHand = -1;
    sfx.select();
    render();
    return;
  }
  if (ui.selectedAttacker) doAttack(ui.selectedAttacker, { type: 'spirit', uid });
}

function chooseKeeper(side) {
  if (state.phase !== 'play' || ui.screen !== 'play') return;
  if (ui.targeting) {
    const wantSide = ui.targeting.target === 'enemy' ? 'rival' : 'player';
    if (side !== wantSide) { flash('That keeper is not a valid target.'); return; }
    doPlay(ui.targeting.index, { type: 'keeper', side });
    return;
  }
  if (ui.selectedAttacker && side === 'rival') {
    doAttack(ui.selectedAttacker, { type: 'keeper' });
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function rivalTurn() {
  const token = ++rivalToken;
  state.phase = 'rival';
  clearSelection();
  render();
  await sleep(850);
  for (let step = 0; step < 24 && state.phase !== 'over'; step++) {
    if (token !== rivalToken) return;
    const decision = rivalDecision(state);
    if (decision.type === 'done') break;
    const before = snapshot();
    if (decision.type === 'play') {
      const result = playCard(state, 'rival', decision.index, decision.target);
      if (!result.ok) break;
      sfx.play();
      render();
      if (result.resonated) { sfx.resonance(); floater('Sable resonates!', 'info', 46, 30); }
    } else if (decision.type === 'attack') {
      const result = attackWith(state, 'rival', decision.uid, decision.target);
      if (!result.ok) break;
      sfx.attack();
      render();
    }
    afterAction(before);
    if (state.phase === 'over') break;
    await sleep(900);
  }
  if (token !== rivalToken || state.phase === 'over') { render(); return; }
  endTurn(state, 'rival');
  state.phase = 'play';
  say(state, `Round ${state.turn}. Your lanterns burn brighter (${state.player.maxEmbers} embers).`, 'dim');
  sfx.turn();
  render();
}

function startMatch() {
  rivalToken++;
  state = newMatch({ seed: (Date.now() % 2147483647) || 7, difficulty: ui.difficulty });
  ui.screen = 'play';
  ui.helpOpen = false;
  clearSelection();
  ui.message = '';
  state.phase = 'play';
  startTurn(state, 'player');
  say(state, 'The festival begins. Pair suits, light spirits, dim Sable.');
  sfx.turn();
  render();
}

function endPlayerTurn() {
  if (state.phase !== 'play' || ui.screen !== 'play') return;
  clearSelection();
  endTurn(state, 'player');
  sfx.draw();
  rivalTurn();
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (action === 'hand') chooseHandCard(Number(el.dataset.index));
  else if (action === 'spirit') chooseSpirit(Number(el.dataset.uid), el.dataset.side);
  else if (action === 'keeper') chooseKeeper(el.dataset.side);
  else if (action === 'end-turn') endPlayerTurn();
  else if (action === 'start') startMatch();
  else if (action === 'difficulty') { ui.difficulty = el.dataset.id; sfx.select(); render(); }
  else if (action === 'help') { ui.helpOpen = true; render(); }
  else if (action === 'close-help') { ui.helpOpen = false; render(); }
  else if (action === 'to-title') { rivalToken++; ui.screen = 'title'; state.phase = 'title'; render(); }
  else if (action === 'sound') { ui.muted = setMuted(!isMuted()); render(); }
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (ui.helpOpen) ui.helpOpen = false;
    clearSelection();
    render();
    return;
  }
  if (key === 'm') { ui.muted = setMuted(!isMuted()); render(); return; }
  if (key === 'h') { ui.helpOpen = !ui.helpOpen; render(); return; }
  if (ui.screen === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startMatch(); return; }
  if (state.phase === 'over' && key === 'r') { startMatch(); return; }
  if (ui.screen !== 'play' || state.phase !== 'play') return;
  if (key >= '1' && key <= '8') { chooseHandCard(Number(key) - 1); return; }
  if (key === 'e') { endPlayerTurn(); return; }
  if (key === 'enter' || key === ' ') {
    event.preventDefault();
    if (ui.targeting) {
      const side = ui.targeting.target === 'enemy' ? 'rival' : 'player';
      doPlay(ui.targeting.index, { type: 'keeper', side });
    } else if (ui.selectedAttacker) {
      const legal = legalAttackTargets(state, 'player');
      if (legal.keeper) doAttack(ui.selectedAttacker, { type: 'keeper' });
      else if (legal.spirits[0]) doAttack(ui.selectedAttacker, { type: 'spirit', uid: legal.spirits[0].uid });
    }
  }
});

// ---- screenshot presets: real states built through the game's own rules ----
function presetBoard(side, ids, ready = true) {
  state[side].board = ids.map((id) => {
    const spirit = freshSpirit(id, side);
    spirit.ready = ready;
    spirit.justPlayed = false;
    return spirit;
  });
}

function battlePreset() {
  state = newMatch({ seed: 424242, difficulty: 'duel' });
  ui.screen = 'play';
  state.phase = 'play';
  state.turn = 5;
  state.stats = { played: 9, damageDealt: 11, spiritsLit: 6, turns: 5 };
  state.player.health = 24;
  state.player.shield = 3;
  state.player.maxEmbers = 6;
  state.player.embers = 4;
  state.player.hand = ['flare-dancer', 'spark-lance', 'koi-lantern', 'lantern-salve', 'ninth-flame'];
  state.player.suitsThisTurn = { ember: 1 };
  presetBoard('player', ['kiln-bear', 'wish-cat', 'mist-heron']);
  state.rival.health = 19;
  state.rival.maxEmbers = 6;
  state.rival.embers = 0;
  state.rival.hand = ['ash-moth', 'still-water', 'seed-sprite', 'comet-owl', 'paper-armor'];
  presetBoard('rival', ['ash-moth', 'briar-stag', 'pond-frog'], false);
  state.rival.board[2].hp = 2;
  state.player.board[1].hp = 2;
  say(state, 'You light Kiln Bear (4/5).');
  say(state, 'Wish Cat strikes Mothkeeper Sable for 3.', 'good');
  say(state, 'Sable plays Ash Moth. Thorns 1. Its wings are warm.');
  say(state, 'Ember resonance is primed: one more Ember card burns Sable.', 'resonance');
  ui.selectedAttacker = state.player.board[1].uid;
}

function endPreset(won) {
  battlePreset();
  clearSelection();
  state.phase = 'over';
  state.winner = won ? 'player' : 'rival';
  state.turn = won ? 9 : 8;
  state.stats = { played: 17, damageDealt: won ? 34 : 19, spiritsLit: 11, turns: state.turn };
  state.player.health = won ? 13 : 0;
  state.player.shield = won ? 3 : 0;
  state.rival.health = won ? 0 : 11;
  state.player.hand = ['comet-owl', 'first-bloom', 'spark-lance'];
}

if (shot === 'battle') battlePreset();
else if (shot === 'win') endPreset(true);
else if (shot === 'loss') endPreset(false);
else if (shot === 'help') { battlePreset(); clearSelection(); ui.helpOpen = true; }

render();
