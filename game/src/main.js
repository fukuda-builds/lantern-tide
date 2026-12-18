(() => {
// main.js — wires the table together: start, play cards, beast turn, win/loss, keys, shot poses.


const { CARD_POOL, newGame, playCard, startTurn, pushLog, beastNextCard, showScreen, renderBattle, renderEnd, cardElement, floater, shake, banner, sfx, toggleSound } = window.LT;
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || undefined;
let state = newGame(seed);
let busy = false;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function describe(actor, card) {
  return `${actor.name} plays ${card.name} — ${card.text}`;
}

function applyEvents(events) {
  for (const ev of events) {
    const who = ev.target === state.player ? "player" : "enemy";
    if (ev.type === "damage" && (ev.amount > 0 || ev.blocked > 0)) {
      floater(ev.amount > 0 ? `-${ev.amount}` : "BLOCKED", `${who}-portrait`, "dmg");
      if (ev.blocked > 0 && ev.amount > 0) floater(`🛡️-${ev.blocked}`, `${who}-portrait`, "shield");
      shake(`${who}-portrait`);
      sfx.damage();
    }
    if (ev.type === "shield") { floater(`+${ev.amount} 🛡️`, `${who}-portrait`, "shield"); sfx.shield(); }
    if (ev.type === "heal" && ev.amount > 0) { floater(`+${ev.amount} ❤️`, `${who}-portrait`, "heal"); sfx.heal(); }
    if (ev.type === "draw") sfx.draw();
    if (ev.type === "resonance") { banner("✨ RESONANCE ✨"); sfx.resonance(); }
  }
}

async function finishIfOver() {
  if (!state.over) return false;
  renderBattle(state, onPlayCard);
  await sleep(1100);
  renderEnd(state);
  if (state.winner === "player") sfx.win(); else sfx.loss();
  return true;
}

async function onPlayCard(uid, el) {
  if (busy || state.phase !== "player" || state.over) return;
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card || card.cost > state.player.oil) return;
  busy = true;
  el.classList.add("playing");
  sfx.play();
  await sleep(320);
  pushLog(state, describe(state.player, card));
  applyEvents(playCard(state, state.player, state.enemy, uid));
  renderBattle(state, onPlayCard);
  busy = false;
  await finishIfOver();
}

async function endTurn() {
  if (busy || state.phase !== "player" || state.over) return;
  busy = true;
  state.phase = "enemy";
  startTurn(state, state.enemy);
  pushLog(state, "— Fog Beast's turn —");
  renderBattle(state, onPlayCard);
  await sleep(750);
  let guard = 0;
  while (!state.over && guard++ < 12) {
    const card = beastNextCard(state);
    if (!card) break;
    pushLog(state, describe(state.enemy, card));
    applyEvents(playCard(state, state.enemy, state.player, card.uid));
    renderBattle(state, onPlayCard);
    await sleep(900);
  }
  if (await finishIfOver()) { busy = false; return; }
  state.turn += 1;
  state.phase = "player";
  startTurn(state, state.player);
  pushLog(state, `— Turn ${state.turn}: your move —`);
  renderBattle(state, onPlayCard);
  busy = false;
}

function startGame() {
  state = newGame(seed);
  busy = false;
  showScreen("battle-screen");
  renderBattle(state, onPlayCard);
  window.__game = state;
}

// Title screen shows one card of each suit, big and readable.
const showcase = ["flare", "break", "current", "moonpool"]
  .map((id) => CARD_POOL.find((c) => c.id === id));
document.getElementById("title-cards").replaceChildren(
  ...showcase.map((card) => cardElement(card, true, null)));

document.getElementById("start-btn").addEventListener("click", startGame);
document.getElementById("again-btn").addEventListener("click", startGame);
document.getElementById("end-turn").addEventListener("click", endTurn);
document.getElementById("sound-btn").addEventListener("click", (e) => {
  e.target.textContent = toggleSound() ? "🔊 Sound on" : "🔇 Sound off";
});
document.addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "7" && state.phase === "player") {
    const card = state.player.hand[Number(e.key) - 1];
    const el = document.querySelectorAll("#player-hand .card")[Number(e.key) - 1];
    if (card && el) onPlayCard(card.uid, el);
  } else if (e.code === "Space" || e.key === "Enter") {
    if (!document.getElementById("title-screen").classList.contains("hidden")) startGame();
    else { e.preventDefault(); endTurn(); }
  } else if (e.key === "r" || e.key === "R") {
    if (!document.getElementById("end-screen").classList.contains("hidden")) startGame();
  }
});

// Screenshot poses (?shot=battle|win|loss): real game states, posed deterministically.
const shot = params.get("shot");
if (shot === "battle" || shot === "win" || shot === "loss") {
  state = newGame(20261218);
  state.turn = 4;
  state.player.life = 22; state.player.shield = 5; state.player.oil = 2;
  state.enemy.life = 17; state.enemy.shield = 4;
  state.player.playedThisTurn = 1;
  pushLog(state, "Keeper plays Lantern Flare — Deal 7 damage.");
  pushLog(state, "Fog Beast plays Breakwater — Gain 9 shield.");
  pushLog(state, "— Turn 4: your move —");
  showScreen("battle-screen");
  renderBattle(state, onPlayCard);
  window.__game = state;
  if (shot === "win" || shot === "loss") {
    state.over = true;
    state.winner = shot === "win" ? "player" : "enemy";
    state.turn = 9;
    state.stats = { damageDealt: 34, damageTaken: 19, cardsPlayed: 17, resonances: 3 };
    if (shot === "loss") { state.player.life = 0; state.enemy.life = 9; }
    else state.enemy.life = 0;
    renderEnd(state);
  }
}
window.__game = state;
window.__endTurn = endTurn;

})();
