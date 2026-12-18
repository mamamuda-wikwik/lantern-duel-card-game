// Lantern Duel — Cards of the Night Market.
// A turn-based card duel against The Lantern Keeper. Each turn you
// refill energy (it grows by 1 every round, up to 7), draw a card,
// and play as many cards as you can afford: strikes, shields, mends,
// draws, energy surges and drains. Playing two or more cards of the
// same suit in one turn triggers a combo bonus on each extra card.
// Reduce the Keeper to 0 life before he does the same to you.
//
// Screenshot states for the make.fun dossier (deterministic, seed=1):
//   ?shot=start  title screen        ?shot=play  rich mid-battle
//   ?shot=win    victory screen      ?shot=loss  defeat screen

import { buildDeck, cardByName } from './cards.js';
import { chooseCard, DIFFICULTIES } from './ai.js';
import { makeRng, shuffle } from './rng.js';
import { render } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const shot = params.get('shot');
let rng = makeRng(seed * 7919 + 13);

const app = document.getElementById('app');
const status = document.getElementById('status');

function freshDuelist(hp) {
  return { hp, maxHp: hp, shield: 0, energy: 0, maxEnergy: 3, hand: [], deck: [], discard: [] };
}

let state;

function newState(difficulty = 'bold') {
  const diff = DIFFICULTIES[difficulty];
  return {
    screen: 'title',
    difficulty,
    round: 1,
    turn: 'player',
    busy: false,
    player: freshDuelist(diff.playerHp),
    enemy: freshDuelist(diff.enemyHp),
    suitPlayed: {},
    log: [],
    banner: '',
    floaters: [],
    lastPlayed: null,
    shake: false,
    muted: isMuted(),
    stats: { played: 0, damageDealt: 0, bestCombo: 0 },
  };
}

function drawCards(who, count) {
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (who.hand.length >= 7) break;
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffle(who.discard, rng);
      who.discard = [];
    }
    who.hand.push(who.deck.pop());
    drawn += 1;
  }
  return drawn;
}

function log(line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.splice(0, state.log.length - 30);
  status.textContent = line;
}

let floaterId = 0;
function floater(text, kind, x, y) {
  const id = ++floaterId;
  state.floaters.push({ id, text, kind, x, y });
  setTimeout(() => {
    state.floaters = state.floaters.filter((f) => f.id !== id);
    draw();
  }, 1500);
}

function draw() {
  state.muted = isMuted();
  app.innerHTML = render(state);
  fitStage();
}

// Scale the fixed 1280x720 stage to whatever window we are in.
function fitStage() {
  const stage = app.querySelector('.stage');
  if (!stage) return;
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);

function startDuel() {
  const difficulty = state.difficulty;
  rng = makeRng(seed * 7919 + 13 + state.round * 0 + Math.floor(performance.now() % 100000) * (shot ? 0 : 1));
  if (shot) rng = makeRng(seed * 7919 + 13);
  state = newState(difficulty);
  state.screen = 'play';
  state.player.deck = buildDeck(rng);
  state.enemy.deck = buildDeck(rng);
  drawCards(state.player, 5);
  drawCards(state.enemy, 5);
  beginTurn('player', true);
  log(`The duel begins on ${DIFFICULTIES[difficulty].label}. Your move, challenger.`);
  sfx.turn();
  draw();
}

function beginTurn(who, first = false) {
  const duelist = state[who];
  state.turn = who;
  state.suitPlayed = {};
  state.banner = '';
  duelist.maxEnergy = Math.min(3 + state.round - 1, 7);
  duelist.energy = duelist.maxEnergy;
  duelist.shield = Math.floor(duelist.shield / 2); // shields fade between turns
  if (!first) drawCards(duelist, 1);
}

function dealDamage(target, amount, byPlayer) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const through = amount - absorbed;
  target.hp = Math.max(0, target.hp - through);
  if (byPlayer) state.stats.damageDealt += through;
  return { absorbed, through };
}

// Applies one card. Returns true if the duel ended.
function applyCard(who, card) {
  const self = state[who];
  const foe = state[who === 'player' ? 'enemy' : 'player'];
  const suitCount = (state.suitPlayed[card.suit] || 0) + 1;
  state.suitPlayed[card.suit] = suitCount;
  const combo = suitCount >= 2;
  const bonus = combo ? 3 : 0;
  if (who === 'player') {
    state.stats.played += 1;
    state.stats.bestCombo = Math.max(state.stats.bestCombo, suitCount);
  }
  state.lastPlayed = { card, by: who };
  const foeY = who === 'player' ? 22 : 66;
  const selfY = who === 'player' ? 66 : 22;
  const name = who === 'player' ? 'You' : 'Keeper';

  switch (card.kind) {
    case 'attack': {
      const total = card.value + bonus;
      const { absorbed, through } = dealDamage(foe, total, who === 'player');
      log(`${name} played ${card.name}: ${total} damage${absorbed ? ` (${absorbed} blocked)` : ''}.`);
      floater(through > 0 ? `-${through}` : 'BLOCKED', 'damage', 38 + rng() * 10, foeY);
      sfx.hit(total >= 11);
      if (total >= 11) { state.shake = true; setTimeout(() => { state.shake = false; draw(); }, 450); }
      break;
    }
    case 'drain': {
      const total = card.value + bonus;
      const { through } = dealDamage(foe, total, who === 'player');
      const healed = Math.min(total, self.maxHp - self.hp);
      self.hp += healed;
      log(`${name} played ${card.name}: dealt ${through}, healed ${healed}.`);
      floater(`-${through}`, 'damage', 40, foeY);
      if (healed) floater(`+${healed} ♥`, 'heal', 40, selfY);
      sfx.hit(false);
      break;
    }
    case 'shield': {
      const total = card.value + bonus;
      self.shield += total;
      log(`${name} played ${card.name}: +${total} shield.`);
      floater(`◆ +${total}`, 'shield', 30, selfY);
      sfx.shield();
      break;
    }
    case 'heal': {
      const total = card.value + bonus;
      const healed = Math.min(total, self.maxHp - self.hp);
      self.hp += healed;
      log(`${name} played ${card.name}: restored ${healed} life.`);
      floater(`+${healed} ♥`, 'heal', 30, selfY);
      sfx.heal();
      break;
    }
    case 'draw': {
      const extra = combo ? 1 : 0;
      const drawn = drawCards(self, card.value + extra);
      log(`${name} played ${card.name}: drew ${drawn} card${drawn === 1 ? '' : 's'}.`);
      floater(`+${drawn} cards`, 'draw', 55, selfY);
      sfx.draw();
      break;
    }
    case 'surge': {
      const total = card.value + bonus;
      self.energy += total;
      log(`${name} played ${card.name}: +${total} energy.`);
      floater(`⚡ +${total}`, 'energy', 55, selfY);
      sfx.combo();
      break;
    }
    default:
      break;
  }

  if (combo) {
    state.banner = `✦ ${card.suit.toUpperCase()} COMBO ×${suitCount}! +${bonus} bonus ✦`;
    sfx.combo();
    setTimeout(() => { if (state.banner) { state.banner = ''; draw(); } }, 1700);
  }
  return checkEnd();
}

function checkEnd() {
  if (state.enemy.hp <= 0) {
    state.screen = 'win';
    log('The Keeper\'s lantern goes out. You win!');
    sfx.win();
    return true;
  }
  if (state.player.hp <= 0) {
    state.screen = 'loss';
    log('Your lantern dims to an ember. The Keeper wins.');
    sfx.loss();
    return true;
  }
  return false;
}

function playFromHand(who, index) {
  const self = state[who];
  const card = self.hand[index];
  if (!card || card.cost > self.energy) return false;
  self.energy -= card.cost;
  self.hand.splice(index, 1);
  self.discard.push(card);
  sfx.play();
  return applyCard(who, card);
}

function endPlayerTurn() {
  if (state.screen !== 'play' || state.turn !== 'player' || state.busy) return;
  state.busy = true;
  log('You end your turn. The Keeper stirs…');
  draw();
  setTimeout(enemyTurn, 650);
}

function enemyTurn() {
  state.round += 0; // round advances after both have played
  beginTurn('enemy');
  draw();
  const step = () => {
    if (state.screen !== 'play') { state.busy = false; draw(); return; }
    const index = chooseCard(state.enemy, state.player, state.suitPlayed, state.difficulty, rng);
    if (index === -1) {
      state.round += 1;
      beginTurn('player');
      state.busy = false;
      log(`Round ${state.round}. Your turn — energy refilled.`);
      sfx.turn();
      draw();
      return;
    }
    const ended = playFromHand('enemy', index);
    draw();
    if (ended) { state.busy = false; draw(); return; }
    setTimeout(step, 820);
  };
  setTimeout(step, 550);
}

// ---------- input ----------

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (action === 'play-card') {
    if (state.screen !== 'play' || state.turn !== 'player' || state.busy) return;
    playFromHand('player', Number(el.dataset.index));
    draw();
  } else if (action === 'end-turn') {
    endPlayerTurn();
  } else if (action === 'start') {
    sfx.click();
    startDuel();
  } else if (action === 'difficulty') {
    state.difficulty = el.dataset.diff;
    const diff = DIFFICULTIES[state.difficulty];
    state.player = freshDuelist(diff.playerHp);
    state.enemy = freshDuelist(diff.enemyHp);
    sfx.click();
    draw();
  } else if (action === 'to-title') {
    const difficulty = state.difficulty;
    state = newState(difficulty);
    draw();
  } else if (action === 'restart') {
    sfx.click();
    startDuel();
  } else if (action === 'mute') {
    setMuted(!isMuted());
    draw();
  }
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === 'r') { startDuel(); return; }
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startDuel(); return; }
  if (state.screen !== 'play' || state.turn !== 'player' || state.busy) return;
  if (key === ' ' || key === 'enter') { event.preventDefault(); endPlayerTurn(); return; }
  const index = Number(key) - 1;
  if (index >= 0 && index < state.player.hand.length) {
    playFromHand('player', index);
    draw();
  }
});

// ---------- deterministic screenshot states ----------

function shotState(kind) {
  rng = makeRng(seed * 7919 + 13);
  state = newState('bold');
  state.player.deck = buildDeck(rng);
  state.enemy.deck = buildDeck(rng);
  if (kind === 'start') {
    drawCards(state.player, 5);
    drawCards(state.enemy, 5);
    state.player.energy = 3; state.player.maxEnergy = 3;
    state.enemy.energy = 3; state.enemy.maxEnergy = 3;
    return;
  }
  state.screen = 'play';
  state.round = 4;
  state.turn = 'player';
  const p = state.player;
  const e = state.enemy;
  p.hp = 27; p.shield = 6; p.maxEnergy = 6; p.energy = 4;
  e.hp = 19; e.shield = 4; e.maxEnergy = 6; e.energy = 2;
  p.hand = ['Dragon Breath', 'Moonlit Veil', 'Herbal Tea', 'Spark Snap', 'Paper Moon', 'Breaking Wave'].map(cardByName);
  e.hand = ['Crescent Jab', 'Foam Guard', 'Kindling', 'Vine Snare', 'Silver Tide'].map(cardByName);
  p.discard = ['Splash', 'Kindling', 'Thorn Flick', 'Crescent Jab', 'Foam Guard', 'Spark Snap'].map(cardByName);
  e.discard = ['Splash', 'Bamboo Screen', 'Lantern Oil', 'Crescent Jab', 'Foam Guard'].map(cardByName);
  p.deck = p.deck.slice(0, 47 - p.hand.length - p.discard.length);
  e.deck = e.deck.slice(0, 47 - e.hand.length - e.discard.length);
  state.suitPlayed = { ember: 2, moon: 1 };
  state.lastPlayed = { card: cardByName('Firecracker'), by: 'player' };
  state.banner = '✦ EMBER COMBO ×2! +3 bonus ✦';
  state.floaters = [
    { id: 1, text: '-11', kind: 'damage', x: 60, y: 17 },
    { id: 2, text: '◆ +6', kind: 'shield', x: 48, y: 56 },
  ];
  state.log = [
    'Round 4. Your turn — energy refilled.',
    'You played Kindling: +2 energy.',
    'You played Spark Snap: 5 damage (4 blocked).',
    'You played Firecracker: 11 damage. Ember combo!',
    'Keeper is at 19 life. Finish him!',
  ];
  state.stats = { played: 11, damageDealt: 23, bestCombo: 2 };
  if (kind === 'win') {
    state.screen = 'win';
    e.hp = 0; e.shield = 0;
    state.banner = '';
    state.floaters = [{ id: 1, text: '-18', kind: 'damage', x: 41, y: 20 }];
    state.lastPlayed = { card: cardByName('Dragon Breath'), by: 'player' };
    state.stats = { played: 14, damageDealt: 42, bestCombo: 3 };
    state.log = [...state.log.slice(0, 3), 'You played Dragon Breath: 18 damage!', 'The Keeper\'s lantern goes out. You win!'];
  }
  if (kind === 'loss') {
    state.screen = 'loss';
    p.hp = 0; p.shield = 0;
    e.hp = 12;
    state.banner = '';
    state.floaters = [{ id: 1, text: '-13', kind: 'damage', x: 38, y: 64 }];
    state.lastPlayed = { card: cardByName('Eclipse'), by: 'enemy' };
    state.stats = { played: 12, damageDealt: 30, bestCombo: 2 };
    state.log = [...state.log.slice(0, 3), 'Keeper played Eclipse: 13 damage!', 'Your lantern dims to an ember.'];
  }
}

if (shot) {
  shotState(shot);
} else {
  state = newState('bold');
  drawCards(state.player, 5);
  drawCards(state.enemy, 5);
  state.player.deck = buildDeck(rng);
  state.enemy.deck = buildDeck(rng);
}
draw();
