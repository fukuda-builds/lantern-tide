(() => {
// state.js — game state and rules: turns, oil (energy), shield, resonance, win/loss.

const { buildDeck } = window.LT;

const MAX_LIFE = 30;
const OIL_PER_TURN = 3;
const HAND_LIMIT = 7;

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeFighter(name, deck) {
  return {
    name, life: MAX_LIFE, shield: 0, oil: OIL_PER_TURN, bonusOil: 0,
    deck, hand: [], discard: [], playedThisTurn: 0, resonanceDone: false,
  };
}

function newGame(seed = Date.now() % 2147483647) {
  const rng = makeRng(seed);
  const state = {
    rng, seed, turn: 1, phase: "player", over: false, winner: null,
    player: makeFighter("Keeper", buildDeck(rng)),
    enemy: makeFighter("Fog Beast", buildDeck(rng)),
    log: [], stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, resonances: 0 },
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.enemy, 4); // keeper moves first; the beast starts a card down
  pushLog(state, "The lamp is lit. Your move, Keeper.");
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

  if (card.damage) events.push(...dealDamage(state, actor, foe, card.damage));
  if (card.shield) { actor.shield += card.shield; events.push({ type: "shield", target: actor, amount: card.shield }); }
  if (card.heal) {
    const healed = Math.min(card.heal, MAX_LIFE - actor.life);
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
    const healed = Math.min(2, MAX_LIFE - actor.life);
    actor.life += healed;
    events.push({ type: "heal", target: actor, amount: healed });
  }
  checkEnd(state);
  return events;
}

function dealDamage(state, actor, foe, amount) {
  const blocked = Math.min(foe.shield, amount);
  foe.shield -= blocked;
  const through = amount - blocked;
  foe.life -= through;
  if (actor === state.player) state.stats.damageDealt += through;
  if (foe === state.player) state.stats.damageTaken += through;
  checkEnd(state);
  return [{ type: "damage", target: foe, amount: through, blocked }];
}

function startTurn(state, fighter) {
  fighter.shield = 0; // last turn's shield melts at dawn; it never stacks forever
  fighter.oil = OIL_PER_TURN + fighter.bonusOil;
  fighter.bonusOil = 0;
  fighter.playedThisTurn = 0;
  fighter.resonanceDone = false;
  drawCards(state, fighter, 1);
}

function checkEnd(state) {
  if (state.over) return;
  if (state.enemy.life <= 0) { state.over = true; state.winner = "player"; }
  else if (state.player.life <= 0) { state.over = true; state.winner = "enemy"; }
}

Object.assign(window.LT, { MAX_LIFE, newGame, playCard, startTurn, pushLog });

})();
