(() => {
// cards.js — the Lantern Tide card pool: four suits, told apart by colour and shape.
// Flame (orange ▲) attacks and burns, Ward (teal ⬟) shields, Tide (blue ≈) draws,
// Moon (violet ☾) heals and drains. Between nights you draft 1 of 3 reward cards.

const SUITS = {
  flame: { name: "Flame", icon: "🔥", shape: "▲", color: "#ff7a29" },
  ward:  { name: "Ward",  icon: "🛡️", shape: "⬟", color: "#1fc8a9" },
  tide:  { name: "Tide",  icon: "🌊", shape: "≈", color: "#2f9df4" },
  moon:  { name: "Moon",  icon: "🌙", shape: "☾", color: "#a678ff" },
};

// effect fields: damage, shield, draw, heal, energy (bonus oil next turn),
// burn (stacks: ticks for that much at the start of the victim's turn, ignores
// shield, then drops by 1), pierce (damage ignores shield), drain (heal for
// the damage that gets through).
const CARD_POOL = [
  { id: "ember",    name: "Ember Spark",   suit: "flame", cost: 1, damage: 4,  text: "Deal 4 damage." },
  { id: "flare",    name: "Lantern Flare", suit: "flame", cost: 2, damage: 7,  text: "Deal 7 damage." },
  { id: "surge",    name: "Tide Surge",    suit: "flame", cost: 3, damage: 10, draw: 1, text: "Deal 10 damage. Draw 1." },
  { id: "cinder",   name: "Cinder Kiss",   suit: "flame", cost: 1, damage: 2, burn: 2, text: "Deal 2 damage. Burn 2." },
  { id: "inferno",  name: "Third Bell Inferno", suit: "flame", cost: 3, damage: 6, burn: 3, text: "Deal 6 damage. Burn 3." },
  { id: "lance",    name: "Light Lance",   suit: "flame", cost: 2, damage: 6, pierce: true, text: "Pierce: deal 6, ignoring shield." },
  { id: "glass",    name: "Glass Shield",  suit: "ward",  cost: 1, shield: 5,  text: "Gain 5 shield." },
  { id: "break",    name: "Breakwater",    suit: "ward",  cost: 2, shield: 9,  text: "Gain 9 shield." },
  { id: "beacon",   name: "Beacon Wall",   suit: "ward",  cost: 3, shield: 13, heal: 2, text: "Gain 13 shield. Heal 2." },
  { id: "aegis",    name: "Tide Aegis",    suit: "ward",  cost: 2, shield: 7, draw: 1, text: "Gain 7 shield. Draw 1." },
  { id: "current",  name: "Swift Current", suit: "tide",  cost: 0, draw: 2,    text: "Draw 2 cards." },
  { id: "undertow", name: "Undertow",      suit: "tide",  cost: 1, damage: 3, draw: 1, text: "Deal 3 damage. Draw 1." },
  { id: "tempest",  name: "Tempest Ledger", suit: "tide", cost: 2, damage: 4, draw: 2, text: "Deal 4 damage. Draw 2." },
  { id: "moonpool", name: "Moonpool",      suit: "moon",  cost: 1, heal: 4, draw: 1, text: "Heal 4. Draw 1." },
  { id: "dawn",     name: "First Dawn",    suit: "moon",  cost: 2, heal: 8,    text: "Heal 8." },
  { id: "siphon",   name: "Moon Siphon",   suit: "moon",  cost: 2, damage: 5, drain: true, text: "Deal 5 damage. Heal for the damage dealt." },
  { id: "kindling", name: "Kindling",      suit: "tide",  cost: 0, energy: 1,  text: "+1 oil next turn." },
  { id: "harpoon",  name: "Fog Harpoon",   suit: "flame", cost: 2, damage: 5, shield: 4, text: "Deal 5 damage. Gain 4 shield." },
  { id: "sunrise",  name: "Sunrise Oath",  suit: "moon",  cost: 3, heal: 6, shield: 8, draw: 1, text: "Heal 6. Gain 8 shield. Draw 1." },
];

const byId = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

// The keeper's starting 24-card deck; drafted rewards are added between nights.
const RECIPE = [
  "ember", "ember", "ember", "flare", "flare", "surge",
  "glass", "glass", "glass", "break", "break", "beacon",
  "current", "current", "undertow", "undertow",
  "moonpool", "moonpool", "dawn", "kindling", "kindling",
  "harpoon", "harpoon", "cinder",
];

// The beast's deck grows teeth on later nights.
const BEAST_RECIPES = {
  1: [
    "ember", "ember", "flare", "flare", "glass", "glass", "break",
    "current", "undertow", "undertow", "moonpool", "dawn",
    "kindling", "harpoon", "harpoon", "cinder", "ember", "glass",
    "break", "current", "moonpool", "flare", "undertow", "kindling",
  ],
  2: [
    "ember", "ember", "flare", "flare", "ember", "glass", "glass", "break", "beacon",
    "current", "undertow", "undertow", "moonpool", "dawn", "glass",
    "kindling", "harpoon", "harpoon", "cinder", "cinder", "aegis",
    "break", "current", "moonpool", "flare",
  ],
  3: [
    "ember", "flare", "flare", "surge", "cinder", "lance", "glass", "break", "beacon",
    "current", "tempest", "undertow", "moonpool", "dawn", "siphon", "beacon",
    "kindling", "harpoon", "cinder", "cinder", "aegis", "break",
    "current", "flare", "siphon",
  ],
};

// Draft rewards: the spicy cards you can add to your deck after each night.
const REWARD_POOL = ["inferno", "lance", "siphon", "tempest", "aegis", "sunrise", "surge", "beacon", "cinder", "dawn"];

let uid = 0;
function buildDeck(rng, recipe = RECIPE) {
  const deck = recipe.map((id) => ({ ...byId[id], uid: ++uid }));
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

window.LT = { SUITS, CARD_POOL, RECIPE, BEAST_RECIPES, REWARD_POOL, buildDeck, cardValue };

})();
