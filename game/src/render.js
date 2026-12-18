(() => {
// render.js — draws the table: portraits, life bars, hands of big readable cards, log, floaters.


const { SUITS, cardValue, beastIntent, NIGHTS } = window.LT;
const $ = (id) => document.getElementById(id);

function showScreen(name) {
  for (const id of ["title-screen", "battle-screen", "draft-screen", "end-screen"]) {
    $(id).classList.toggle("hidden", id !== name);
  }
}

function cardElement(card, playable, onPlay) {
  const suit = SUITS[card.suit];
  const el = document.createElement("button");
  el.className = `card suit-${card.suit}` + (playable ? " playable" : " unplayable");
  el.style.setProperty("--suit", suit.color);
  el.innerHTML = `
    <span class="cost">${card.cost}</span>
    <span class="suit-shape">${suit.shape}</span>
    <span class="card-icon">${suit.icon}</span>
    <span class="card-value">${cardValue(card)}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-text">${card.text}</span>`;
  el.title = `${card.name} — ${card.text}`;
  if (onPlay) el.addEventListener("click", () => onPlay(card.uid, el));
  return el;
}

function cardBack() {
  const el = document.createElement("div");
  el.className = "card card-back";
  el.innerHTML = `<span class="back-lantern">🏮</span><span class="back-waves">≈ ≈ ≈</span>`;
  return el;
}

function renderFighter(prefix, fighter) {
  $(`${prefix}-hp`).textContent = `${Math.max(0, fighter.life)}/${fighter.maxLife}`;
  $(`${prefix}-hpfill`).style.width = `${Math.max(0, (fighter.life / fighter.maxLife) * 100)}%`;
  $(`${prefix}-shield`).textContent = `🛡️ ${fighter.shield}`;
  $(`${prefix}-energy`).textContent = `⚡ ${fighter.oil} oil`;
  const burnEl = $(`${prefix}-burn`);
  burnEl.textContent = `🔥 burn ${fighter.burn}`;
  burnEl.classList.toggle("hidden", fighter.burn <= 0);
  $(`${prefix}-deck-n`).textContent = fighter.deck.length;
}

function renderBattle(state, onPlay) {
  renderFighter("player", state.player);
  renderFighter("enemy", state.enemy);
  $("enemy-face").textContent = state.enemy.face ?? "👹";
  $("enemy-name").textContent = state.enemy.name.toUpperCase();
  $("night-pill").innerHTML =
    `🌙 Night ${state.night} of ${NIGHTS.length} ` +
    NIGHTS.map((n) => `<span class="${n.night < state.night ? "night-done" : n.night === state.night ? "night-now" : "night-todo"}">●</span>`).join("");
  $("intent").textContent = beastIntent(state);

  const enemyHand = $("enemy-hand");
  enemyHand.replaceChildren(...state.enemy.hand.map(() => cardBack()));

  const playerHand = $("player-hand");
  const myTurn = state.phase === "player" && !state.over;
  playerHand.replaceChildren(...state.player.hand.map((card) =>
    cardElement(card, myTurn && card.cost <= state.player.oil, myTurn ? onPlay : null)));

  $("log").innerHTML = state.log.map((line) => `<div>${line}</div>`).join("");
  const played = state.player.playedThisTurn;
  $("resonance").innerHTML = state.phase === "player"
    ? `Resonance ${"●".repeat(Math.min(3, played))}${"○".repeat(Math.max(0, 3 - played))} <span>play 3 cards: 3 dmg + heal 2</span>`
    : `Turn ${state.turn} — the ${state.enemy.name} moves…`;
  $("end-turn").disabled = !myTurn;
  $("end-turn").textContent = myTurn ? "End Turn ⏭" : "Beast's turn…";
}

// Between nights: pick 1 of 3 reward cards to add to your deck.
function renderDraft(state, choices, onPick) {
  $("draft-title").textContent = `DAWN OF NIGHT ${state.night}`;
  $("draft-text").textContent =
    `The ${state.enemy.name} dissolves. Dawn mends you fully, and the tide offers a gift — ` +
    `choose one card to add to your deck for Night ${state.night + 1}.`;
  $("draft-cards").replaceChildren(...choices.map((card) => {
    const el = cardElement(card, true, () => onPick(card));
    el.classList.add("draft-card");
    return el;
  }));
  showScreen("draft-screen");
}

function floater(text, targetId, cls) {
  const host = $(targetId);
  const box = host.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${box.left + box.width / 2 + (Math.random() * 60 - 30)}px`;
  el.style.top = `${box.top + 10}px`;
  $("floaters").appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function shake(id) {
  const el = $(id);
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

function banner(text) {
  const el = $("banner");
  el.textContent = text;
  el.classList.remove("hidden");
  el.classList.remove("banner-pop");
  void el.offsetWidth;
  el.classList.add("banner-pop");
  setTimeout(() => el.classList.add("hidden"), 1500);
}

function confettiLanterns() {
  const host = $("confetti");
  host.replaceChildren();
  for (let i = 0; i < 42; i++) {
    const el = document.createElement("span");
    el.textContent = ["🏮", "✨", "🌊", "⭐"][i % 4];
    el.style.left = `${Math.random() * 100}%`;
    el.style.animationDelay = `${Math.random() * 1.2}s`;
    el.style.fontSize = `${18 + Math.random() * 26}px`;
    host.appendChild(el);
  }
  setTimeout(() => host.replaceChildren(), 4200);
}

function renderEnd(state, campaign) {
  const won = state.winner === "player";
  const stats = campaign?.stats ?? state.stats;
  $("end-icon").textContent = won ? "🏆" : "🌫️";
  $("end-title").textContent = won ? "DAWN BREAKS" : "THE FOG WINS";
  $("end-text").textContent = won
    ? "Three nights, three beasts, one unbroken light. Ships pass safely, Keeper."
    : `The lamp gutters out on Night ${state.night}. Light it again, Keeper.`;
  $("end-stats").innerHTML = `
    <div><b>${won ? NIGHTS.length : state.night - 1}/${NIGHTS.length}</b><span>nights survived</span></div>
    <div><b>${stats.damageDealt}</b><span>damage dealt</span></div>
    <div><b>${stats.cardsPlayed}</b><span>cards played</span></div>
    <div><b>${stats.resonances}</b><span>resonances</span></div>`;
  showScreen("end-screen");
  if (won) confettiLanterns();
}

Object.assign(window.LT, { showScreen, renderBattle, renderDraft, renderEnd, cardElement, floater, shake, banner });

})();
