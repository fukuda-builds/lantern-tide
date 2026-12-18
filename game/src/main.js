(() => {
// main.js — wires the table together: campaign of three nights, play cards,
// beast turn, draft between nights, win/loss, keys, screenshot poses.


const { CARD_POOL, RECIPE, REWARD_POOL, NIGHTS, newGame, playCard, startTurn, pushLog, beastNextCard, showScreen, renderBattle, renderDraft, renderEnd, cardElement, floater, shake, banner, sfx, toggleSound } = window.LT;
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || undefined;

// Campaign carry-over: your life and deck persist across the three nights.
let campaign = null;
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
    if (ev.type === "burn") { floater(`🔥 burn ${ev.amount}`, `${who}-portrait`, "dmg"); sfx.damage(); }
    if (ev.type === "draw") sfx.draw();
    if (ev.type === "resonance") { banner("✨ RESONANCE ✨"); sfx.resonance(); }
  }
}

function foldStats() {
  if (!campaign) return;
  for (const k of Object.keys(campaign.stats)) campaign.stats[k] += state.stats[k];
}

async function finishIfOver() {
  if (!state.over) return false;
  renderBattle(state, onPlayCard);
  await sleep(1100);
  foldStats();
  if (state.winner === "player" && state.night < NIGHTS.length) {
    // Dawn: full heal, draft 1 of 3 reward cards, then the next night falls.
    campaign.playerLife = state.player.maxLife; // dawn: full heal, the draft is the real reward
    const pool = [...REWARD_POOL];
    const choices = [];
    for (let i = 0; i < 3; i++) {
      const id = pool.splice(Math.floor(state.rng() * pool.length), 1)[0];
      choices.push(CARD_POOL.find((c) => c.id === id));
    }
    sfx.win();
    renderDraft(state, choices, (card) => {
      campaign.playerRecipe.push(card.id);
      startNight(state.night + 1);
    });
  } else {
    renderEnd(state, campaign);
    if (state.winner === "player") sfx.win(); else sfx.loss();
  }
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
  applyEvents(startTurn(state, state.enemy)); // beast's burn ticks first
  pushLog(state, `— ${state.enemy.name}'s turn —`);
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
  applyEvents(startTurn(state, state.player)); // your burn ticks at dawn
  pushLog(state, `— Turn ${state.turn}: your move —`);
  renderBattle(state, onPlayCard);
  busy = false;
  await finishIfOver();
}

function startNight(night) {
  state = newGame(seed, {
    night,
    playerLife: campaign.playerLife,
    playerRecipe: campaign.playerRecipe,
  });
  busy = false;
  showScreen("battle-screen");
  renderBattle(state, onPlayCard);
  banner(`🌙 NIGHT ${night}`);
  window.__game = state;
}

function startGame() {
  campaign = {
    playerLife: undefined,
    playerRecipe: [...RECIPE],
    stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, resonances: 0 },
  };
  startNight(1);
}

// Title screen shows one card of each suit, big and readable.
const showcase = ["inferno", "break", "current", "siphon"]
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

// Screenshot poses (?shot=battle|draft|win|loss): real game states, posed deterministically.
const shot = params.get("shot");
if (shot === "battle" || shot === "draft" || shot === "win" || shot === "loss") {
  campaign = {
    playerLife: 22, playerRecipe: [...RECIPE, "inferno"],
    stats: { damageDealt: 34, damageTaken: 19, cardsPlayed: 17, resonances: 3 },
  };
  state = newGame(20261218, { night: 2, playerLife: 22, playerRecipe: campaign.playerRecipe });
  state.turn = 4;
  state.player.shield = 5; state.player.oil = 2;
  state.enemy.life = 21; state.enemy.shield = 4; state.enemy.burn = 2;
  state.player.playedThisTurn = 1;
  pushLog(state, "Keeper plays Cinder Kiss — Deal 2 damage. Burn 2.");
  pushLog(state, "Fog Beast plays Breakwater — Gain 9 shield.");
  pushLog(state, "— Turn 4: your move —");
  showScreen("battle-screen");
  renderBattle(state, onPlayCard);
  window.__game = state;
  if (shot === "draft") {
    const choices = ["inferno", "lance", "sunrise"].map((id) => CARD_POOL.find((c) => c.id === id));
    renderDraft(state, choices, () => {});
  }
  if (shot === "win" || shot === "loss") {
    state.over = true;
    state.winner = shot === "win" ? "player" : "enemy";
    if (shot === "win") state.night = 3;
    state.turn = 9;
    state.stats = { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, resonances: 0 };
    if (shot === "loss") { state.player.life = 0; state.enemy.life = 9; }
    else state.enemy.life = 0;
    renderEnd(state, campaign);
  }
}
window.__game = state;
window.__endTurn = endTurn;

})();
