// Tests: world shape, forecast=resolver, return effects, bot completes runs.
import assert from 'node:assert';
import { buildWorld, QUESTS } from './game/src/world.js';
import { tollOptions, resolveToll, returnEffect } from './game/src/encounter.js';
import { newGame, move, choose, tileAt } from './game/src/game.js';

// BFS bot: path to the east/west gate (or home), settling tolls by trick.
function botStep(s) {
  if (s.encounter) { choose(s, 2); return; }
  const reg = s.world.regions[s.region];
  const goalX = s.returning ? 0 : (reg.questPos && !s.questDone ? reg.questPos.x : 33);
  const seen = new Map([[`${s.x},${s.y}`, null]]);
  const queue = [[s.x, s.y]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === goalX && y === 7) {
      let cur = [x, y], prev = seen.get(`${x},${y}`);
      while (prev && !(prev[0] === s.x && prev[1] === s.y)) { cur = prev; prev = seen.get(`${cur[0]},${cur[1]}`); }
      move(s, cur[0] - s.x, cur[1] - s.y); return;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (seen.has(k) || nx < 0 || ny < 0 || nx > 33 || ny > 14) continue;
      if (['#', '^', 'T', 'X'].includes(tileAt(s, nx, ny))) continue;
      seen.set(k, [x, y]); queue.push([nx, ny]);
    }
  }
}

let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log('ok', name); };

ok('nine regions, one quest, true clue', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const w = buildWorld(seed);
    assert.equal(w.regions.length, 9);
    assert.ok(QUESTS[w.questKind]);
    assert.ok(w.questRegion >= 8 && w.questRegion <= 9);
    assert.match(w.clueText, new RegExp(`region ${w.questRegion}`));
    assert.equal(w.regions.filter(r => r.questPos).length, 1);
    assert.equal(w.regions.filter(r => r.gear).length, 5);
  }
});

ok('forecast equals resolver for every toll choice', () => {
  for (let seed = 1; seed <= 100; seed++) {
    for (let choice = 0; choice < 3; choice++) {
      const s = newGame(seed);
      s.gear = ['rope', 'lantern', 'salt', 'bell', 'mirror'];
      const keeper = s.world.regions[3].keeper; keeper.region = 3;
      const forecast = tollOptions(s, keeper)[choice];
      const hpBefore = s.hp;
      const res = resolveToll(s, keeper, choice);
      assert.equal(res.ok, forecast.ok);
      if (forecast.ok) {
        assert.equal(hpBefore - s.hp, forecast.take);
        if (forecast.spend) assert.ok(!s.gear.includes(forecast.spend));
        assert.ok(returnEffect(keeper));
      }
    }
  }
});

ok('three settlements change the return three ways', () => {
  const texts = ['paid', 'bled', 'tricked'].map(settled =>
    returnEffect({ settled }).text);
  assert.equal(new Set(texts).size, 3);
});

ok('death ends the run with an outcome', () => {
  const s = newGame(7); s.hp = 1;
  const keeper = s.world.regions[2].keeper; keeper.region = 2; keeper.toll = 5;
  resolveToll(s, keeper, 1);
  assert.ok(s.dead); assert.match(s.outcome, /DIED/);
});

ok('bot walks east, quests, returns west on 100 seeds', () => {
  let wins = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const s = newGame(seed);
    s.gear = ['rope', 'lantern', 'salt', 'bell', 'mirror'];
    for (let i = 0; i < 3000 && !s.won && !s.dead; i++) botStep(s);
    if (s.won) wins++;
  }
  assert.ok(wins >= 90, `bot wins ${wins}/100`);
  console.log('bot wins', wins + '/100');
});

console.log(passed, 'tests passed');
