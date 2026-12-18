// The Lantern Keeper's brain. It scores every affordable card in hand
// against the current table state, then plays the best one, re-scores,
// and repeats until nothing is worth playing. Difficulty changes how
// carefully it chooses and how much life it starts with:
//
//   calm   - picks among its affordable cards almost at random,
//            sometimes ends the turn early. A gentle first duel.
//   bold   - greedy: always the highest-scoring card, loves combos.
//   fierce - greedy plus foresight: values lethal damage, shields up
//            when hurt, heals before striking, hunts suit combos.

export const DIFFICULTIES = {
  calm: { key: 'calm', label: 'Calm', blurb: 'A friendly keeper. Learn the ropes.', enemyHp: 34, playerHp: 40 },
  bold: { key: 'bold', label: 'Bold', blurb: 'The keeper plays to win.', enemyHp: 42, playerHp: 40 },
  fierce: { key: 'fierce', label: 'Fierce', blurb: 'Every lantern burns against you.', enemyHp: 50, playerHp: 40 },
};

function scoreCard(card, self, foe, suitPlayed, difficulty) {
  const comboReady = (suitPlayed[card.suit] || 0) >= 1;
  let score = 0;
  switch (card.kind) {
    case 'attack': {
      const through = Math.max(0, card.value - foe.shield);
      score = card.value * 1.15 + through * 0.5;
      if (through >= foe.hp) score += 100; // lethal: take it
      if (comboReady) score += 4;
      break;
    }
    case 'drain': {
      score = card.value * 1.7;
      if (self.hp < self.maxHp * 0.6) score += 4;
      if (comboReady) score += 3;
      break;
    }
    case 'shield': {
      const missing = self.maxHp - self.hp;
      score = card.value * (difficulty === 'fierce' && missing > 8 ? 1.25 : 0.85);
      if (self.shield >= 12) score *= 0.4; // already well guarded
      break;
    }
    case 'heal': {
      const missing = self.maxHp - self.hp;
      if (missing <= 2) return -5; // never waste a feast at full life
      score = Math.min(card.value, missing) * (difficulty === 'fierce' ? 1.35 : 1.05);
      break;
    }
    case 'draw':
      score = self.hand.length <= 3 ? 7 : 4.5;
      break;
    case 'surge':
      // Only worth it if it unlocks a bigger card still in hand.
      score = self.hand.some((c) => c !== card && c.cost > self.energy && c.cost <= self.energy + card.value) ? 8 : 1.5;
      break;
    default:
      score = 1;
  }
  // Prefer spending energy efficiently, but do not hoard cheap cards.
  score -= card.cost * 0.35;
  if (comboReady) score += 2.5;
  return score;
}

// Returns the index into self.hand of the next card to play, or -1 to end the turn.
export function chooseCard(self, foe, suitPlayed, difficulty, rng) {
  const affordable = [];
  self.hand.forEach((card, index) => {
    if (card.cost <= self.energy) affordable.push(index);
  });
  if (affordable.length === 0) return -1;

  if (difficulty === 'calm') {
    if (rng() < 0.18) return -1; // sometimes just smiles and passes
    return affordable[Math.floor(rng() * affordable.length)];
  }

  let best = -1;
  let bestScore = 0.5; // a card must be at least slightly worth it
  for (const index of affordable) {
    const card = self.hand[index];
    let score = scoreCard(card, self, foe, suitPlayed, difficulty);
    if (difficulty === 'bold') score += rng() * 1.6; // a little swagger
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  }
  return best;
}
