// Rendering: builds the whole table as HTML strings from game state.
// main.js owns the state and the rules; this module only draws.
// State shape (see main.js): screen, difficulty, round, turn, busy,
// player/enemy {hp,maxHp,shield,energy,maxEnergy,hand,deck,discard},
// suitPlayed, log[], banner, floaters[], lastPlayed, shake, muted,
// stats {played,damageDealt,bestCombo}.

import { SUITS, KIND_LABEL, suitGlyph, effectText } from './cards.js';
import { DIFFICULTIES } from './ai.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

// Two sagging strings of coloured bulbs across the top of the market.
function stringLights() {
  const colours = ['#ffd166', '#fb7185', '#2dd4bf', '#f4c542', '#a78bfa', '#4ade80'];
  let bulbs = '';
  for (let row = 0; row < 2; row += 1) {
    const yBase = row === 0 ? 6 : 34;
    const sag = row === 0 ? 46 : 38;
    for (let i = 0; i <= 28; i += 1) {
      const t = i / 28;
      const x = 20 + t * 1240;
      const y = yBase + Math.sin(t * Math.PI) * sag + (row ? Math.sin(t * Math.PI * 3) * 5 : 0);
      const c = colours[(i + row * 3) % colours.length];
      bulbs += `<span class="bulb" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;background:${c};box-shadow:0 0 14px 4px ${c}66"></span>`;
    }
  }
  return `<div class="lights" aria-hidden="true">${bulbs}</div>`;
}

function lantern(side) {
  return `<div class="lantern lantern-${side}" aria-hidden="true">
    <div class="lantern-string"></div>
    <div class="lantern-body"><div class="lantern-flame"></div></div>
    <div class="lantern-tassel"></div>
  </div>`;
}

function keeperAvatar() {
  return `<svg viewBox="0 0 80 80" class="avatar-svg" aria-hidden="true">
    <circle cx="40" cy="40" r="38" fill="#2b1b4d"/>
    <path d="M14 34 Q40 6 66 34 L60 38 Q40 22 20 38 Z" fill="#f4c542"/>
    <circle cx="40" cy="46" r="17" fill="#f2c99a"/>
    <circle cx="33" cy="44" r="2.6" fill="#26202e"/><circle cx="47" cy="44" r="2.6" fill="#26202e"/>
    <path d="M33 54 Q40 59 47 54" stroke="#26202e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M24 66 Q40 58 56 66 L56 78 L24 78 Z" fill="#7c3aed"/>
    <circle cx="63" cy="58" r="8" fill="#ffd166" opacity="0.95"/>
    <circle cx="63" cy="58" r="13" fill="#ffd166" opacity="0.25"/>
  </svg>`;
}

function playerAvatar() {
  return `<svg viewBox="0 0 80 80" class="avatar-svg" aria-hidden="true">
    <circle cx="40" cy="40" r="38" fill="#083344"/>
    <path d="M52 14a24 24 0 1 0 12 34A27 27 0 0 1 52 14z" fill="#f4c542"/>
    <circle cx="40" cy="48" r="16" fill="#f2c99a"/>
    <path d="M24 44 Q26 30 40 30 Q54 30 56 44 Q48 36 40 37 Q32 36 24 44Z" fill="#134e4a"/>
    <circle cx="34" cy="48" r="2.6" fill="#26202e"/><circle cx="46" cy="48" r="2.6" fill="#26202e"/>
    <path d="M34 57 Q40 62 46 57" stroke="#26202e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M23 72 Q40 63 57 72 L57 79 L23 79 Z" fill="#0f766e"/>
  </svg>`;
}

function hpBar(who) {
  const pct = Math.max(0, Math.min(100, (who.hp / who.maxHp) * 100));
  const tone = pct > 50 ? 'hp-good' : pct > 25 ? 'hp-warn' : 'hp-low';
  return `<div class="hpbar"><div class="hpfill ${tone}" style="width:${pct.toFixed(1)}%"></div>
    <span class="hptext">♥ ${who.hp} / ${who.maxHp}</span></div>`;
}

function energyPips(who) {
  let pips = '';
  for (let i = 0; i < Math.max(who.maxEnergy, who.energy); i += 1) {
    pips += `<span class="pip${i < who.energy ? ' pip-on' : ''}"></span>`;
  }
  return `<div class="energy" title="Energy"><span class="energy-label">⚡ ${who.energy}</span>${pips}</div>`;
}

function shieldBadge(who) {
  if (!who.shield) return '<span class="shield-badge shield-none">◆ Shield 0</span>';
  return `<span class="shield-badge">◆ Shield ${who.shield}</span>`;
}

function pileCounts(who) {
  return `<div class="piles"><span>Deck ${who.deck.length}</span><span>Discard ${who.discard.length}</span></div>`;
}

export function cardFace(card, { playable = false, index = -1, small = false } = {}) {
  const suit = SUITS[card.suit];
  const tag = index >= 0 ? 'button' : 'div';
  const attrs = index >= 0
    ? ` type="button" data-action="play-card" data-index="${index}" ${playable ? '' : 'disabled'} aria-label="${esc(card.name)}, cost ${card.cost}, ${esc(effectText(card))}"`
    : '';
  return `<${tag} class="card suit-${card.suit}${playable ? ' playable' : ''}${small ? ' card-small' : ''}"${attrs}
    style="--suit:${suit.colour};--suit-deep:${suit.deep};--suit-soft:${suit.soft}">
    <span class="card-cost" title="Energy cost">${card.cost}</span>
    <span class="card-kind">${KIND_LABEL[card.kind]}</span>
    <span class="card-art">${suitGlyph(card.suit, small ? 44 : 58)}<span class="card-value">${card.value}</span></span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-suit">${suit.label}</span>
    <span class="card-text">${esc(effectText(card))}</span>
    ${index >= 0 ? `<span class="card-key">${index + 1}</span>` : ''}
  </${tag}>`;
}

function cardBack(i, total) {
  const rot = (i - (total - 1) / 2) * 4;
  return `<div class="card-back" style="transform:rotate(${rot}deg) translateY(${Math.abs(i - (total - 1) / 2) * 3}px)">
    <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
      <rect x="15" y="10" width="18" height="26" rx="8" fill="#ffd166"/>
      <rect x="15" y="10" width="18" height="26" rx="8" fill="none" stroke="#b45309" stroke-width="2"/>
      <path d="M24 10v26M18 12v22M30 12v22" stroke="#b45309" stroke-width="1.6"/>
      <path d="M24 4v6M24 36v6" stroke="#f4c542" stroke-width="2.4" stroke-linecap="round"/>
    </svg>
  </div>`;
}

function comboTracker(state) {
  const chips = Object.values(SUITS).map((suit) => {
    const n = state.suitPlayed[suit.key] || 0;
    return `<span class="combo-chip${n >= 1 ? ' combo-hot' : ''}" style="--suit:${suit.colour}">
      ${suitGlyph(suit.key, 18)} ${suit.label} ×${n}</span>`;
  }).join('');
  return `<div class="combo-tracker"><span class="combo-title">Combo:</span>${chips}</div>`;
}

function logPanel(state) {
  const lines = state.log.slice(-7).map((line) => `<div class="log-line">${esc(line)}</div>`).join('');
  return `<aside class="log"><h3>Battle log</h3>${lines || '<div class="log-line">The market hushes…</div>'}</aside>`;
}

function centreZone(state) {
  const played = state.lastPlayed
    ? `<div class="played-wrap"><div class="played-by">${state.lastPlayed.by === 'player' ? 'You played' : 'Keeper played'}</div>${cardFace(state.lastPlayed.card, { small: true })}</div>`
    : `<div class="played-empty">Play a glowing card,<br>or end your turn.</div>`;
  const banner = state.banner ? `<div class="banner">${esc(state.banner)}</div>` : '';
  return `<section class="centre">${played}${banner}</section>`;
}

function floaters(state) {
  return state.floaters.map((f) => `<div class="floater floater-${f.kind}" style="left:${f.x}%;top:${f.y}%">${esc(f.text)}</div>`).join('');
}

function titleOverlay(state) {
  const diffButtons = Object.values(DIFFICULTIES).map((d) => `
    <button type="button" class="diff-btn${state.difficulty === d.key ? ' diff-on' : ''}" data-action="difficulty" data-diff="${d.key}">
      <strong>${d.label}</strong><span>${d.blurb}</span><span class="diff-hp">Keeper ♥ ${d.enemyHp}</span>
    </button>`).join('');
  const fan = ['moon', 'wave', 'ember', 'leaf'].map((s, i) => `
    <div class="fan-card" style="--suit:${SUITS[s].colour};--suit-deep:${SUITS[s].deep};transform:rotate(${(i - 1.5) * 11}deg) translateY(${Math.abs(i - 1.5) * 10}px)">
      ${suitGlyph(s, 64)}<span>${SUITS[s].label}</span>
    </div>`).join('');
  return `<div class="overlay overlay-title">
    <div class="title-kicker">✦ CARDS OF THE NIGHT MARKET ✦</div>
    <h1 class="game-title">LANTERN<br>DUEL</h1>
    <div class="fan">${fan}</div>
    <p class="title-sub">Out-duel <strong>The Lantern Keeper</strong> across a glowing market table.
    Spend energy, chain <strong>same-suit combos</strong> for bonus power, and dim his lantern to zero life.</p>
    <div class="howto">
      <span><b>Click</b> or keys <b>1–6</b> play a card</span>
      <span><b>Space</b> ends your turn</span>
      <span><b>2+ of a suit</b> in one turn = combo bonus</span>
      <span><b>R</b> restarts</span>
    </div>
    <div class="diff-row">${diffButtons}</div>
    <button type="button" class="start-btn" data-action="start">🏮 &nbsp;Begin the Duel</button>
  </div>`;
}

function endOverlay(state) {
  const won = state.screen === 'win';
  return `<div class="overlay overlay-end ${won ? 'overlay-win' : 'overlay-loss'}">
    <div class="end-glyph">${won ? '🏮' : '🌙'}</div>
    <h1 class="end-title">${won ? 'YOU WIN!' : 'THE LANTERN DIMS…'}</h1>
    <p class="end-sub">${won
      ? 'The Keeper bows, and every lantern in the market flares in your honour.'
      : 'The Keeper smiles and hangs your lantern a little lower. Shuffle up and try again.'}</p>
    <div class="end-stats">
      <div><strong>${state.round}</strong><span>Rounds</span></div>
      <div><strong>${state.stats.played}</strong><span>Cards played</span></div>
      <div><strong>${state.stats.damageDealt}</strong><span>Damage dealt</span></div>
      <div><strong>×${state.stats.bestCombo}</strong><span>Best combo</span></div>
      <div><strong>${DIFFICULTIES[state.difficulty].label}</strong><span>Difficulty</span></div>
    </div>
    <div class="end-actions">
      <button type="button" class="start-btn" data-action="start">Play Again</button>
      <button type="button" class="ghost-btn" data-action="to-title">Change Difficulty</button>
    </div>
  </div>`;
}

export function render(state) {
  const p = state.player;
  const e = state.enemy;
  const myTurn = state.screen === 'play' && state.turn === 'player' && !state.busy;
  const hand = p.hand.map((card, i) => {
    const rot = (i - (p.hand.length - 1) / 2) * 2.2;
    return `<div class="hand-slot" style="transform:rotate(${rot}deg)">${cardFace(card, { playable: myTurn && card.cost <= p.energy, index: i })}</div>`;
  }).join('');
  const enemyHand = e.hand.map((_, i) => cardBack(i, e.hand.length)).join('');

  return `
  <div class="stage${state.shake ? ' shake' : ''}">
    ${stringLights()}${lantern('left')}${lantern('right')}
    <header class="topbar">
      <div class="brand">🏮 LANTERN DUEL</div>
      <div class="round-pill">Round ${state.round} · ${state.turn === 'player' ? 'Your turn' : "Keeper's turn"} · ${DIFFICULTIES[state.difficulty].label}</div>
      <div class="top-actions">
        <button type="button" class="icon-btn" data-action="mute" aria-label="Toggle sound">${state.muted ? '🔇' : '🔊'}</button>
        <button type="button" class="icon-btn" data-action="restart" aria-label="Restart duel">↻</button>
      </div>
    </header>

    <section class="duelist duelist-enemy">
      <div class="portrait">${keeperAvatar()}<div class="portrait-name">The Lantern Keeper</div></div>
      <div class="duelist-main">
        ${hpBar(e)}
        <div class="duelist-row">${shieldBadge(e)}${energyPips(e)}${pileCounts(e)}
          <span class="hand-count">${e.hand.length} cards in hand</span></div>
      </div>
      <div class="enemy-hand">${enemyHand || '<span class="no-cards">no cards</span>'}</div>
    </section>

    <div class="middle">
      ${centreZone(state)}
      ${logPanel(state)}
    </div>

    <section class="duelist duelist-player">
      <div class="portrait">${playerAvatar()}<div class="portrait-name">You, the Challenger</div></div>
      <div class="duelist-main">
        ${hpBar(p)}
        <div class="duelist-row">${shieldBadge(p)}${energyPips(p)}${pileCounts(p)}</div>
        ${comboTracker(state)}
      </div>
      <button type="button" class="end-turn" data-action="end-turn" ${myTurn ? '' : 'disabled'}>
        ${state.turn === 'player' ? 'End Turn ⏎' : 'Keeper is playing…'}
      </button>
    </section>

    <section class="player-hand">${hand || '<span class="no-cards">Your hand is empty — end the turn to draw.</span>'}</section>
    ${floaters(state)}
    ${state.screen === 'title' ? titleOverlay(state) : ''}
    ${state.screen === 'win' || state.screen === 'loss' ? endOverlay(state) : ''}
  </div>`;
}
