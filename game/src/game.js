// Game state and turns: keyboard movement, toll encounters, quest, return.
import { buildWorld, QUESTS, W, H } from './world.js';
import { resolveToll, returnEffect } from './encounter.js';

export function newGame(seed) {
  const world = buildWorld(seed);
  return { seed, world, region: 0, x: 2, y: Math.floor(H / 2), hp: 12, maxHp: 12,
    gear: [], questDone: false, returning: false, dead: false, won: false,
    outcome: '', encounter: null, turns: 0,
    log: `Seed ${seed}. ${QUESTS[world.questKind].title}. East, nine regions. Keepers will toll you.` };
}

const SOLID = new Set(['#', '^', 'T', 'X']);
export function tileAt(state, x, y) {
  const reg = state.world.regions[state.region];
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  if (state.returning && reg.keeper?.settled === 'tricked' && x === W - 4 && y === reg.keeper.y) return 'X';
  return reg.grid[y][x];
}

export function move(state, dx, dy) {
  if (state.dead || state.won || state.encounter) return state;
  const nx = state.x + dx, ny = state.y + dy;
  const reg = state.world.regions[state.region];
  const t = tileAt(state, nx, ny);
  state.turns++;
  if (t === 'K' && reg.keeper && !reg.keeper.settled) {
    reg.keeper.region = state.region;
    state.encounter = reg.keeper;
    state.log = `${reg.keeper.name} blocks the gate. "Toll, walker. Choose how you pay."`;
    return state;
  }
  if (SOLID.has(t)) { state.log = 'The mountain says no.'; return state; }
  if (t === '+' && nx === W - 1) { // east gate
    if (reg.keeper && !reg.keeper.settled) { state.log = 'The keeper tolls this gate first.'; return state; }
    state.region++; state.x = 1; state.y = Math.floor(H / 2);
    state.log = `Region ${state.region + 1}/9: ${state.world.regions[state.region].name}.`;
    return enterRegion(state);
  }
  if (t === '+' && nx === 0) { // west gate
    if (state.region === 0) return state;
    state.region--; state.x = W - 2; state.y = Math.floor(H / 2);
    state.log = `Back into region ${state.region + 1}/9: ${state.world.regions[state.region].name}.`;
    return enterRegion(state);
  }
  if (t === '<') {
    if (state.questDone) { state.won = true;
      state.outcome = `HOME. Quest done, ${state.hp} HP left, ${state.turns} turns, seed ${state.seed}.`; }
    else state.log = 'Home is west, but the quest is east.';
    return state;
  }
  state.x = nx; state.y = ny;
  if (reg.gear && reg.gearPos && nx === reg.gearPos.x && ny === reg.gearPos.y
      && !state.gear.includes(reg.gear.id)) {
    state.gear.push(reg.gear.id);
    reg.grid[ny][nx] = '.';
    state.log = `Found the ${reg.gear.name} (${reg.gear.verb}). Keepers want tools; gates fear them.`;
  }
  if (t === '?') state.log = state.world.clueText;
  if (reg.questPos && nx === reg.questPos.x && ny === reg.questPos.y && !state.questDone) {
    state.questDone = true; state.returning = true;
    reg.grid[ny][nx] = '.';
    state.log = QUESTS[state.world.questKind].done + ' Now walk WEST home — the pass has changed.';
  }
  return state;
}

function enterRegion(state) {
  const reg = state.world.regions[state.region];
  if (state.returning && reg.keeper?.settled && !reg.keeper.returned) {
    reg.keeper.returned = true;
    const fx = returnEffect(reg.keeper);
    state.hp = Math.min(state.maxHp, state.hp + fx.heal) - fx.harm;
    state.log += ` ${reg.keeper.name} ${fx.text}.`;
    if (state.hp <= 0) { state.dead = true;
      state.outcome = `DIED on the way home, region ${state.region + 1} of 9, seed ${state.seed}.`; }
  }
  return state;
}

export function choose(state, choice) {
  if (!state.encounter) return state;
  const keeper = state.encounter;
  const res = resolveToll(state, keeper, choice);
  if (res.ok) {
    state.encounter = null;
    const reg = state.world.regions[state.region];
    reg.grid[keeper.y][keeper.x] = '.';
    state.x = keeper.x; state.y = keeper.y;
  }
  return state;
}
