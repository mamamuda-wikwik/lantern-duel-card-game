// The four suits of the night market and the card catalogue.
// Suits are told apart by colour AND by shape, so a card stays
// readable even in a small thumbnail or for colour-blind eyes:
//   Moon  - a gold crescent
//   Wave  - a teal double wave
//   Ember - a coral flame
//   Leaf  - a green leaf
// Every glyph is an inline SVG path drawn by suitGlyph(); the game
// ships no image files and makes no network requests.

import { shuffle } from './rng.js';

export const SUITS = {
  moon: { key: 'moon', label: 'Moon', colour: '#f4c542', deep: '#8a5a12', soft: '#fff3cf' },
  wave: { key: 'wave', label: 'Wave', colour: '#2dd4bf', deep: '#0f766e', soft: '#ccfbf1' },
  ember: { key: 'ember', label: 'Ember', colour: '#fb7185', deep: '#9f1239', soft: '#ffe4e6' },
  leaf: { key: 'leaf', label: 'Leaf', colour: '#4ade80', deep: '#166534', soft: '#dcfce7' },
};

export const SUIT_KEYS = Object.keys(SUITS);

// Inline SVG for each suit, drawn inside a 48x48 viewBox.
export function suitGlyph(suit, size = 40) {
  const c = SUITS[suit].colour;
  const d = SUITS[suit].deep;
  const paths = {
    moon: `<path d="M33 6a19 19 0 1 0 9 34A22 22 0 0 1 33 6z" fill="${c}" stroke="${d}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="36" cy="13" r="3" fill="${c}"/>`,
    wave: `<path d="M4 18c6-7 12-7 18 0s12 7 22 0" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M4 32c6-7 12-7 18 0s12 7 22 0" fill="none" stroke="${d}" stroke-width="5" stroke-linecap="round"/>`,
    ember: `<path d="M24 4c3 9 12 13 12 24a12 12 0 1 1-24 0c0-6 3-10 6-14 1 4 3 6 5 7-1-6 0-12 1-17z" fill="${c}" stroke="${d}" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 24c2 4 5 6 5 10a5 5 0 1 1-10 0c0-4 3-6 5-10z" fill="#fff7ed"/>`,
    leaf: `<path d="M40 6C22 8 10 18 9 36c-0 3 1 5 4 5 18-1 28-13 29-31 0-3-1-4-2-4z" fill="${c}" stroke="${d}" stroke-width="2.4" stroke-linejoin="round"/><path d="M13 38C20 28 29 19 38 12" fill="none" stroke="${d}" stroke-width="2.6" stroke-linecap="round"/>`,
  };
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${paths[suit]}</svg>`;
}

// Card kinds: attack, shield, heal, draw, surge (gain energy), drain.
export const KIND_LABEL = {
  attack: 'STRIKE',
  shield: 'GUARD',
  heal: 'MEND',
  draw: 'DRAW',
  surge: 'SURGE',
  drain: 'DRAIN',
};

// One row per distinct card design. `copies` is how many go into a deck.
const CATALOGUE = [
  // Moon - patient, tricky, card advantage
  { suit: 'moon', name: 'Crescent Jab', cost: 1, kind: 'attack', value: 4, copies: 3 },
  { suit: 'moon', name: 'Paper Moon', cost: 1, kind: 'draw', value: 2, copies: 2 },
  { suit: 'moon', name: 'Moonlit Veil', cost: 2, kind: 'shield', value: 7, copies: 2 },
  { suit: 'moon', name: 'Silver Tide', cost: 2, kind: 'attack', value: 7, copies: 2 },
  { suit: 'moon', name: 'Full Moon Feast', cost: 3, kind: 'heal', value: 8, copies: 1 },
  { suit: 'moon', name: 'Eclipse', cost: 4, kind: 'attack', value: 13, copies: 1 },
  // Wave - flowing shields and steady pressure
  { suit: 'wave', name: 'Splash', cost: 1, kind: 'attack', value: 4, copies: 3 },
  { suit: 'wave', name: 'Foam Guard', cost: 1, kind: 'shield', value: 5, copies: 3 },
  { suit: 'wave', name: 'Undertow', cost: 2, kind: 'drain', value: 5, copies: 2 },
  { suit: 'wave', name: 'Breaking Wave', cost: 3, kind: 'attack', value: 10, copies: 2 },
  { suit: 'wave', name: 'Calm Harbour', cost: 2, kind: 'heal', value: 6, copies: 1 },
  { suit: 'wave', name: 'Tsunami Bell', cost: 5, kind: 'attack', value: 17, copies: 1 },
  // Ember - raw damage and energy
  { suit: 'ember', name: 'Spark Snap', cost: 1, kind: 'attack', value: 5, copies: 3 },
  { suit: 'ember', name: 'Kindling', cost: 0, kind: 'surge', value: 2, copies: 2 },
  { suit: 'ember', name: 'Firecracker', cost: 2, kind: 'attack', value: 8, copies: 2 },
  { suit: 'ember', name: 'Lantern Oil', cost: 1, kind: 'draw', value: 2, copies: 2 },
  { suit: 'ember', name: 'Bonfire Roar', cost: 3, kind: 'attack', value: 11, copies: 2 },
  { suit: 'ember', name: 'Dragon Breath', cost: 5, kind: 'attack', value: 18, copies: 1 },
  // Leaf - healing, guarding, outlasting
  { suit: 'leaf', name: 'Thorn Flick', cost: 1, kind: 'attack', value: 4, copies: 3 },
  { suit: 'leaf', name: 'Bamboo Screen', cost: 2, kind: 'shield', value: 8, copies: 3 },
  { suit: 'leaf', name: 'Herbal Tea', cost: 2, kind: 'heal', value: 7, copies: 2 },
  { suit: 'leaf', name: 'Vine Snare', cost: 2, kind: 'drain', value: 5, copies: 2 },
  { suit: 'leaf', name: 'Banyan Heart', cost: 4, kind: 'heal', value: 13, copies: 1 },
  { suit: 'leaf', name: 'Falling Forest', cost: 4, kind: 'attack', value: 13, copies: 1 },
];

export function effectText(card) {
  switch (card.kind) {
    case 'attack': return `Deal ${card.value} damage`;
    case 'shield': return `Gain ${card.value} shield`;
    case 'heal': return `Restore ${card.value} life`;
    case 'draw': return `Draw ${card.value} cards`;
    case 'surge': return `Gain ${card.value} energy`;
    case 'drain': return `Deal ${card.value}, heal ${card.value}`;
    default: return '';
  }
}

let nextId = 1;

export function buildDeck(rng) {
  const cards = [];
  for (const row of CATALOGUE) {
    for (let i = 0; i < row.copies; i += 1) {
      cards.push({
        id: nextId++,
        suit: row.suit,
        name: row.name,
        cost: row.cost,
        kind: row.kind,
        value: row.value,
      });
    }
  }
  return shuffle(cards, rng);
}

export function cardByName(name) {
  const row = CATALOGUE.find((r) => r.name === name);
  if (!row) throw new Error(`unknown card ${name}`);
  return { id: nextId++, suit: row.suit, name: row.name, cost: row.cost, kind: row.kind, value: row.value };
}

export function deckSize() {
  return CATALOGUE.reduce((sum, row) => sum + row.copies, 0);
}
