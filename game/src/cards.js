(() => {
// cards.js — the Lantern Tide card pool: four suits, told apart by colour and shape.
// Flame (orange ▲) attacks, Ward (teal ⬟) shields, Tide (blue ≈) draws, Moon (violet ☾) heals.

const SUITS = {
  flame: { name: "Flame", icon: "🔥", shape: "▲", color: "#ff7a29" },
  ward:  { name: "Ward",  icon: "🛡️", shape: "⬟", color: "#1fc8a9" },
  tide:  { name: "Tide",  icon: "🌊", shape: "≈", color: "#2f9df4" },
  moon:  { name: "Moon",  icon: "🌙", shape: "☾", color: "#a678ff" },
};

// effect fields: damage, shield, draw, heal, energy (bonus oil next turn)
const CARD_POOL = [
  { id: "ember",    name: "Ember Spark",   suit: "flame", cost: 1, damage: 4,  text: "Deal 4 damage." },
  { id: "flare",    name: "Lantern Flare", suit: "flame", cost: 2, damage: 7,  text: "Deal 7 damage." },
  { id: "surge",    name: "Tide Surge",    suit: "flame", cost: 3, damage: 10, draw: 1, text: "Deal 10 damage. Draw 1." },
  { id: "glass",    name: "Glass Shield",  suit: "ward",  cost: 1, shield: 5,  text: "Gain 5 shield." },
  { id: "break",    name: "Breakwater",    suit: "ward",  cost: 2, shield: 9,  text: "Gain 9 shield." },
  { id: "beacon",   name: "Beacon Wall",   suit: "ward",  cost: 3, shield: 13, heal: 2, text: "Gain 13 shield. Heal 2." },
  { id: "current",  name: "Swift Current", suit: "tide",  cost: 0, draw: 2,    text: "Draw 2 cards." },
  { id: "undertow", name: "Undertow",      suit: "tide",  cost: 1, damage: 3, draw: 1, text: "Deal 3 damage. Draw 1." },
  { id: "moonpool", name: "Moonpool",      suit: "moon",  cost: 1, heal: 4, draw: 1, text: "Heal 4. Draw 1." },
  { id: "dawn",     name: "First Dawn",    suit: "moon",  cost: 2, heal: 8,    text: "Heal 8." },
  { id: "kindling", name: "Kindling",      suit: "tide",  cost: 0, energy: 1,  text: "+1 oil next turn." },
  { id: "harpoon",  name: "Fog Harpoon",   suit: "flame", cost: 2, damage: 5, shield: 4, text: "Deal 5 damage. Gain 4 shield." },
];

const byId = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

// One 24-card deck, same for keeper and beast: attacks, shields, draw and heal in balance.
const RECIPE = [
  "ember", "ember", "ember", "flare", "flare", "surge",
  "glass", "glass", "glass", "break", "break", "beacon",
  "current", "current", "undertow", "undertow",
  "moonpool", "moonpool", "dawn", "kindling", "kindling",
  "harpoon", "harpoon", "flare",
];

let uid = 0;
function buildDeck(rng) {
  const deck = RECIPE.map((id) => ({ ...byId[id], uid: ++uid }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function cardValue(card) {
  // One big readable number per card: its main effect.
  return card.damage ?? card.shield ?? card.heal ?? card.draw ?? card.energy ?? 0;
}

window.LT = { SUITS, CARD_POOL, buildDeck, cardValue };

})();
