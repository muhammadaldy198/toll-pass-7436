// Encounter: every ordinary keeper encounter is a toll with three exact
// forecasts. PAY spends gear and buys a friend for the return; BLEED keeps
// gear and makes an enemy for the return; TRICK spends a gear verb and
// seals the old road behind you. Forecast and resolver are one function.
import { GEAR } from './world.js';

export function tollOptions(state, keeper) {
  const want = GEAR.find(g => g.id === keeper.wants);
  const hasWant = state.gear.includes(keeper.wants);
  const trickGear = GEAR.find(g => state.gear.includes(g.id));
  const weak = keeper.wants === state.world.weakness;
  return [
    { key: '1', verb: 'PAY THE TOLL', ok: hasWant,
      deal: hasWant ? `Give the ${want.name}. Pass unharmed.`
                    : `It wants the ${want.name} — you do not carry it.`,
      take: 0, spend: hasWant ? keeper.wants : null,
      back: 'RETURN: this keeper holds your bridge and heals you +3.' },
    { key: '2', verb: 'BLEED PAST', ok: true,
      deal: `Force the gate. Keep every tool you carry.`,
      take: keeper.toll, spend: null,
      back: 'RETURN: this keeper enrages and hunts you for +2 more.' },
    { key: '3', verb: trickGear ? `TRICK: ${trickGear.verb}` : 'TRICK',
      ok: !!trickGear,
      deal: trickGear
        ? `Use the ${trickGear.name}${weak ? ' — the clue says it fears this' : ''}. Slip by, take ${weak ? 0 : 1}.`
        : 'No gear, no trick. Find a tool first.',
      take: trickGear ? (weak ? 0 : 1) : 0, spend: null,
      back: 'RETURN: the old road seals with X; you detour through snow.' },
  ];
}

export function resolveToll(state, keeper, choice) {
  const opt = tollOptions(state, keeper)[choice];
  if (!opt || !opt.ok) return { ok: false, log: 'That way is closed.' };
  state.hp -= opt.take;
  if (opt.spend) state.gear = state.gear.filter(g => g !== opt.spend);
  keeper.settled = ['paid', 'bled', 'tricked'][choice];
  state.log = `${keeper.name}: ${opt.verb}. ` +
    (opt.take ? `You take ${opt.take} harm. ` : 'No harm. ') + opt.back;
  if (state.hp <= 0) { state.dead = true; state.outcome = `DIED at the toll of ${keeper.name}, region ${keeper.region + 1} of 9.`; }
  return { ok: true, opt, log: state.log };
}

// What the return journey does to a region, by how its toll was settled.
export function returnEffect(keeper) {
  if (!keeper || !keeper.settled) return null;
  return {
    paid: { glyph: 'H', text: 'holds your bridge (+3 heal)', heal: 3, harm: 0 },
    bled: { glyph: '!', text: 'ENRAGED — hunts you (+2 harm)', heal: 0, harm: 2 },
    tricked: { glyph: 'X', text: 'old road sealed — snow detour around the X', heal: 0, harm: 0 },
  }[keeper.settled];
}
