// Entry: keyboard turns, seed from URL, deterministic shot states for
// screenshots (real renders of this same code, driven to named moments).
import { newGame, move, choose, tileAt } from './game.js';
import { render } from './render.js';
import { hashSeed } from './rng.js';

const params = new URLSearchParams(location.search);
let seed = params.get('seed') ? hashSeed(params.get('seed')) % 100000 : 7436;
let state = newGame(seed);
const el = document.getElementById('app');
const draw = () => render(state, el);

// Walk east along the middle row, settling tolls, until a named moment.
function drive(until) {
  for (let i = 0; i < 900; i++) {
    if (until(state)) return;
    if (state.encounter) { choose(state, state.gear.length ? 2 : 1); continue; }
    const reg = state.world.regions[state.region];
    const goalX = state.returning ? 0 : (reg.questPos && !state.questDone ? reg.questPos.x : 33);
    const seen = new Map([[`${state.x},${state.y}`, null]]);
    const queue = [[state.x, state.y]];
    let stepped = false;
    while (queue.length && !stepped) {
      const [x, y] = queue.shift();
      if (x === goalX && y === 7) {
        let cur = [x, y], prev = seen.get(`${x},${y}`);
        while (prev && !(prev[0] === state.x && prev[1] === state.y)) {
          cur = prev; prev = seen.get(`${cur[0]},${cur[1]}`);
        }
        move(state, cur[0] - state.x, cur[1] - state.y); stepped = true; break;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
        if (seen.has(k) || nx < 0 || ny < 0 || nx > 33 || ny > 14) continue;
        if (['#', '^', 'T', 'X'].includes(tileAt(state, nx, ny))) continue;
        seen.set(k, [x, y]); queue.push([nx, ny]);
      }
    }
    if (!stepped || state.dead || state.won) return;
  }
}
const shot = params.get('shot');
if (shot === 'toll') { state.gear = ['rope', 'lantern']; drive(s => !!s.encounter && s.region >= 2); }
if (shot === 'return') { state.gear = ['rope', 'lantern', 'salt', 'bell', 'mirror'];
  drive(s => s.returning && s.region <= 5); }
if (shot === 'end') { state.gear = ['rope', 'lantern', 'salt', 'bell', 'mirror'];
  drive(s => s.won || s.dead); if (!state.won && !state.dead) { state.hp = 0; state.dead = true;
    state.outcome = `DIED at a toll, region ${state.region + 1} of 9, seed ${state.seed}.`; } }
draw();

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'r') { seed = (seed * 31 + 7) % 100000; state = newGame(seed); }
  else if (state.encounter && ['1', '2', '3'].includes(k)) choose(state, Number(k) - 1);
  else if (k === 'arrowright' || k === 'd') move(state, 1, 0);
  else if (k === 'arrowleft' || k === 'a') move(state, -1, 0);
  else if (k === 'arrowup' || k === 'w') move(state, 0, -1);
  else if (k === 'arrowdown' || k === 's') move(state, 0, 1);
  else return;
  e.preventDefault(); draw();
});
