(() => {
// state.js — game state and rules: turns, oil (energy), shield, burn, resonance,
// and the three-night campaign (each night a bigger beast; draft a card between).

const { buildDeck, RECIPE, BEAST_RECIPES } = window.LT;

const MAX_LIFE = 30;
const OIL_PER_TURN = 3;
const HAND_LIMIT = 7;

// The campaign: survive all three nights. Life carries over (full heal at dawn),
// and after each night you draft 1 of 3 reward cards into your deck.
const NIGHTS = [
  { night: 1, name: "Fog Pup",       face: "🐺", life: 20, oil: 3, startShield: 0 },
  { night: 2, name: "Fog Beast",     face: "👹", life: 23, oil: 3, startShield: 0 },
  { night: 3, name: "Fog Leviathan", face: "🐙", life: 31, oil: 3, startShield: 6 },
];

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeFighter(name, deck, maxLife, oil) {
  return {
    name, life: maxLife, maxLife, shield: 0, burn: 0, oil, baseOil: oil, bonusOil: 0,
    deck, hand: [], discard: [], playedThisTurn: 0, resonanceDone: false,
  };
}

// opts: { night, playerLife, playerRecipe } — campaign carry-over between nights.
function newGame(seed = Date.now() % 2147483647, opts = {}) {
  const rng = makeRng(seed);
  const spec = NIGHTS[(opts.night ?? 1) - 1] ?? NIGHTS[0];
  const state = {
    rng, seed, turn: 1, phase: "player", over: false, winner: null, night: spec.night,
    player: makeFighter("Keeper", buildDeck(rng, opts.playerRecipe ?? RECIPE), MAX_LIFE, OIL_PER_TURN),
    enemy: makeFighter(spec.name, buildDeck(rng, BEAST_RECIPES[spec.night]), spec.life, spec.oil),
    log: [], stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, resonances: 0 },
  };
  state.enemy.face = spec.face;
  state.enemy.shield = spec.startShield;
  if (opts.playerLife != null) state.player.life = Math.min(MAX_LIFE, opts.playerLife);
  drawCards(state, state.player, 5);
  drawCards(state, state.enemy, 4); // keeper moves first; the beast starts a card down
  pushLog(state, `Night ${spec.night}: the ${spec.name} comes for the light. Your move, Keeper.`);
  return state;
}

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

function drawCards(state, fighter, count) {
  for (let i = 0; i < count; i++) {
    if (fighter.hand.length >= HAND_LIMIT) return;
    if (fighter.deck.length === 0) {
      fighter.deck = fighter.discard.splice(0);
      for (let k = fighter.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [fighter.deck[k], fighter.deck[j]] = [fighter.deck[j], fighter.deck[k]];
      }
      if (fighter.deck.length === 0) return;
    }
    fighter.hand.push(fighter.deck.pop());
  }
}

// Returns a list of events for the renderer: {type, target, amount, card}
function playCard(state, actor, foe, cardUid) {
  const events = [];
  const index = actor.hand.findIndex((c) => c.uid === cardUid);
  if (index < 0 || state.over) return events;
  const card = actor.hand[index];
  if (card.cost > actor.oil) return events;
  actor.hand.splice(index, 1);
  actor.discard.push(card);
  actor.oil -= card.cost;
  actor.playedThisTurn += 1;
  if (actor === state.player) state.stats.cardsPlayed += 1;
  events.push({ type: "play", actor, card });

  if (card.damage) {
    const dealt = dealDamage(state, actor, foe, card.damage, card.pierce);
    events.push(...dealt);
    if (card.drain && dealt[0].amount > 0 && !state.over) {
      const healed = Math.min(dealt[0].amount, actor.maxLife - actor.life);
      actor.life += healed;
      events.push({ type: "heal", target: actor, amount: healed });
    }
  }
  if (card.burn && !state.over) {
    foe.burn += card.burn;
    events.push({ type: "burn", target: foe, amount: card.burn });
  }
  if (card.shield) { actor.shield += card.shield; events.push({ type: "shield", target: actor, amount: card.shield }); }
  if (card.heal) {
    const healed = Math.min(card.heal, actor.maxLife - actor.life);
    actor.life += healed;
    events.push({ type: "heal", target: actor, amount: healed });
  }
  if (card.draw) { drawCards(state, actor, card.draw); events.push({ type: "draw", target: actor, amount: card.draw }); }
  if (card.energy) { actor.bonusOil += card.energy; events.push({ type: "energy", target: actor, amount: card.energy }); }

  // Resonance: the third card played in one turn rings the lamp bell.
  if (actor.playedThisTurn === 3 && !actor.resonanceDone && !state.over) {
    actor.resonanceDone = true;
    if (actor === state.player) state.stats.resonances += 1;
    events.push({ type: "resonance", actor });
    events.push(...dealDamage(state, actor, foe, 3));
    const healed = Math.min(2, actor.maxLife - actor.life);
    actor.life += healed;
    events.push({ type: "heal", target: actor, amount: healed });
  }
  checkEnd(state);
  return events;
}

function dealDamage(state, actor, foe, amount, pierce = false) {
  const blocked = pierce ? 0 : Math.min(foe.shield, amount);
  foe.shield -= blocked;
  const through = amount - blocked;
  foe.life -= through;
  if (actor === state.player) state.stats.damageDealt += through;
  if (foe === state.player) state.stats.damageTaken += through;
  checkEnd(state);
  return [{ type: "damage", target: foe, amount: through, blocked, pierce }];
}

// Start of a fighter's turn: shield melts, burn ticks (ignores shield, then
// drops by 1), oil refills, draw 1. Returns events so the renderer can show
// the burn tick — it can kill before you even move.
function startTurn(state, fighter) {
  const events = [];
  fighter.shield = 0; // last turn's shield melts at dawn; it never stacks forever
  if (fighter.burn > 0 && !state.over) {
    const foe = fighter === state.player ? state.enemy : state.player;
    events.push(...dealDamage(state, foe, fighter, fighter.burn, true));
    pushLog(state, `🔥 ${fighter.name} burns for ${fighter.burn}.`);
    fighter.burn = Math.max(0, fighter.burn - 1);
  }
  fighter.oil = fighter.baseOil + fighter.bonusOil;
  fighter.bonusOil = 0;
  fighter.playedThisTurn = 0;
  fighter.resonanceDone = false;
  if (!state.over) drawCards(state, fighter, 1);
  return events;
}

function checkEnd(state) {
  if (state.over) return;
  if (state.enemy.life <= 0) { state.over = true; state.winner = "player"; }
  else if (state.player.life <= 0) { state.over = true; state.winner = "enemy"; }
}

Object.assign(window.LT, { MAX_LIFE, NIGHTS, newGame, playCard, startTurn, pushLog });

})();
