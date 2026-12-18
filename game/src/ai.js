(() => {
// ai.js — the beast: a readable opponent. It shields when hurt, heals when low,
// sets you burning, and otherwise spends its oil on the biggest attack it can
// afford. Its intent is shown every turn so you can counter it.

function beastIntent(state) {
  const beast = state.enemy;
  const affordable = beast.hand.filter((c) => c.cost <= beast.oil);
  if (affordable.length === 0) return "Intent: gathering fog…";
  if (beast.life <= 12 && affordable.some((c) => c.heal)) return "Intent: 🌙 will heal";
  if (affordable.some((c) => c.burn)) return "Intent: 🔥 will set you burning";
  if (state.player.shield >= 8 && affordable.some((c) => c.pierce || c.damage >= 7)) return "Intent: 🔥 heavy attack";
  if (beast.shield === 0 && affordable.some((c) => c.shield)) return "Intent: 🛡️ will shield";
  if (affordable.some((c) => c.damage)) return "Intent: 🔥 will attack";
  return "Intent: 🌊 drawing cards";
}

// Picks the beast's next card, or null when it is done. Called repeatedly with delays
// so the player can watch each card land.
function beastNextCard(state) {
  const beast = state.enemy;
  const affordable = beast.hand.filter((c) => c.cost <= beast.oil);
  if (affordable.length === 0 || state.over) return null;

  const by = (key) => affordable.filter((c) => c[key]).sort((a, b) => b[key] - a[key])[0];

  // Lethal first: finish the keeper if it can (pierce ignores shield).
  const lethal = affordable.find((c) =>
    (c.damage ?? 0) >= state.player.life + (c.pierce ? 0 : state.player.shield));
  if (lethal) return lethal;
  // Free cards first: they build toward Resonance.
  const free = affordable.find((c) => c.cost === 0);
  if (free) return free;
  // Hurt and unshielded: wall up or mend.
  if (beast.life <= 11 && by("heal")) return by("heal");
  if (beast.shield === 0 && beast.life <= 16 && by("shield")) return by("shield");
  // Burn early so it ticks all fight; drain when hurt.
  if (state.turn <= 3 && by("burn")) return by("burn");
  if (beast.life <= 18 && affordable.some((c) => c.drain)) return affordable.find((c) => c.drain);
  // Otherwise the biggest swing it can afford; draw cards keep the hand full.
  if (by("damage")) return by("damage");
  if (by("shield")) return by("shield");
  if (by("heal") && beast.life < beast.maxLife) return by("heal");
  return affordable[0];
}

Object.assign(window.LT, { beastIntent, beastNextCard });

})();
