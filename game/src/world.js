// World: nine seeded regions west->east, one quest, one true clue, gear gates.
import { makeRng } from './rng.js';

export const W = 34, H = 15;
export const REGION_NAMES = ['Pine Foot', 'Clue Stones', 'Rope Bridge', 'Lantern Dark',
  'Salt Flats', 'Bell Hollow', 'Mirror Ice', 'Quest Shrine', 'High Teeth'];
export const GEAR = [
  { id: 'rope', glyph: 'r', verb: 'SWING', name: 'cliff rope' },
  { id: 'lantern', glyph: 'l', verb: 'BLIND', name: 'storm lantern' },
  { id: 'salt', glyph: 's', verb: 'SCATTER', name: 'grave salt' },
  { id: 'bell', glyph: 'b', verb: 'RING', name: 'hollow bell' },
  { id: 'mirror', glyph: 'm', verb: 'REFLECT', name: 'ice mirror' },
];
export const QUESTS = {
  relic: { title: 'RECOVER THE SUN RELIC', glyph: '*', done: 'Relic in your pack. The pass knows.' },
  curse: { title: 'BREAK THE PASS CURSE', glyph: '%', done: 'Curse broken. The stones stop whispering.' },
  beast: { title: 'DRIVE OUT THE HIGH BEAST', glyph: 'B', done: 'The High Beast flees over the teeth.' },
};
const KEEPERS = ['Toll Goat', 'Bridge Wraith', 'Gate Hound', 'Snow Taxman',
  'Old Tollkeeper', 'Pass Widow', 'Iron Mule', 'Teeth Collector'];

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const questKind = rng.pick(Object.keys(QUESTS));
  const questRegion = 8 + rng.int(2); // regions 8 or 9 (1-based)
  const weakness = rng.pick(GEAR).id;
  const regions = [];
  for (let r = 0; r < 9; r++) {
    const grid = [];
    for (let y = 0; y < H; y++) {
      const row = [];
      for (let x = 0; x < W; x++) {
        let t = '.';
        if (x === 0 || x === W - 1 || y === 0 || y === H - 1) t = '#';
        else if (rng.chance(0.07)) t = rng.pick(['^', 'T', '#']);
        row.push(t);
      }
      grid.push(row);
    }
    // Carve a guaranteed winding path west door -> east door.
    let y = 2 + rng.int(H - 4);
    for (let x = 1; x < W - 1; x++) {
      grid[y][x] = '.';
      if (rng.chance(0.4)) y = Math.max(1, Math.min(H - 2, y + rng.pick([-1, 1])));
      grid[y][x] = '.';
    }
    grid[y][W - 2] = '.';
    const midY = Math.floor(H / 2);
    grid[midY][0] = r === 0 ? '<' : '+';
    grid[midY][W - 1] = r === 8 ? '#' : '+';
    for (let x = 1; x < W - 1; x++) grid[midY][x] = '.'; // the pass road itself
    const free = () => {
      for (;;) {
        const x = 2 + rng.int(W - 4), yy = 1 + rng.int(H - 2);
        if (grid[yy][x] === '.') return { x, y: yy };
      }
    };
    const gearHere = r >= 1 && r <= 5 ? GEAR[r - 1] : null;
    const gearPos = gearHere ? free() : null;
    if (gearPos) grid[gearPos.y][gearPos.x] = gearHere.glyph;
    const keeper = r >= 1 && r <= 7
      ? { name: KEEPERS[r - 1], x: W - 4, y: midY, toll: 2 + rng.int(3),
          wants: rng.pick(GEAR).id, settled: null }
      : null;
    if (keeper) grid[keeper.y][keeper.x] = 'K';
    regions.push({ index: r, name: REGION_NAMES[r], grid, keeper,
      gear: gearHere, gearPos, clue: r === 1 ? free() : null,
      questPos: r + 1 === questRegion ? { x: W - 6, y: midY } : null });
    if (regions[r].clue) grid[regions[r].clue.y][regions[r].clue.x] = '?';
    if (regions[r].questPos) grid[midY][W - 6] = QUESTS[questKind].glyph;
  }
  return { seed, questKind, questRegion, weakness, regions,
    clueText: `True clue: the quest waits in region ${questRegion}; ` +
      `its keeper fears the ${GEAR.find(g => g.id === weakness).name}.` };
}
