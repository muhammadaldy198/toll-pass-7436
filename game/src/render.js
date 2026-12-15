// Render: ASCII map left, quest panel right, toll cards across the bottom.
// Every brief item is on screen in words: seed, region, quest, clue, gear,
// the encounter choice with exact forecasts, the changed return, outcome.
import { QUESTS, GEAR, W, H } from './world.js';
import { tollOptions, returnEffect } from './encounter.js';
import { tileAt } from './game.js';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COLORS = { '#': '#5b6b7f', '^': '#9db4cc', 'T': '#3f7d4e', '.': '#22303f',
  '@': '#ffd94d', 'K': '#ff5d5d', '?': '#6ee7ff', '+': '#ffb04d', '<': '#8dff6e',
  'X': '#ff5d5d', '*': '#ffe97a', '%': '#d98dff', 'B': '#ff8a5d' };

export function render(state, el) {
  const reg = state.world.regions[state.region];
  let map = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let t = tileAt(state, x, y);
      if (x === state.x && y === state.y) t = '@';
      else if (state.returning && reg.keeper?.settled && x === reg.keeper.x && y === reg.keeper.y)
        t = returnEffect(reg.keeper).glyph;
      const gear = GEAR.find(g => g.glyph === t);
      const color = COLORS[t] || (gear ? '#7dffcb' : '#cfe3f5');
      map += `<span style="color:${color}">${esc(t)}</span>`;
    }
    map += '\n';
  }
  const gearNames = state.gear.length
    ? state.gear.map(id => GEAR.find(g => g.id === id).name).join(', ') : 'none yet';
  const phase = state.won ? 'HOME' : state.dead ? 'DEAD'
    : state.returning ? 'RETURN WEST — pass changed' : 'EAST to the quest';
  let cards = '';
  if (state.encounter) {
    cards = '<div class="cards">' + tollOptions(state, state.encounter).map(o => `
      <div class="card ${o.ok ? '' : 'closed'}">
        <div class="verb">[${o.key}] ${esc(o.verb)}</div>
        <div class="deal">${esc(o.deal)}</div>
        <div class="take">${o.take ? `TAKE ${o.take} harm` : 'TAKE 0 harm'}${o.spend ? ' · spends gear' : ''}</div>
        <div class="back">${esc(o.back)}</div>
      </div>`).join('') + '</div>';
  }
  const end = (state.dead || state.won)
    ? `<div class="end">${esc(state.outcome)}<br><span>Press R for a new seed.</span></div>` : '';
  el.innerHTML = `
  <header>TOLL PASS <span>When the Mountain Calls</span></header>
  <main>
    <pre class="map">${map}</pre>
    <aside>
      <div class="big">REGION ${state.region + 1} / 9</div>
      <div>${esc(reg.name)} · seed ${state.seed}</div>
      <div class="quest">QUEST: ${QUESTS[state.world.questKind].title}<br>
        in region ${state.world.questRegion}${state.questDone ? ' — DONE, go home' : ''}</div>
      <div>HP ${'█'.repeat(Math.max(0, state.hp))}${'░'.repeat(Math.max(0, state.maxHp - state.hp))} ${state.hp}/${state.maxHp}</div>
      <div>GEAR: ${esc(gearNames)}</div>
      <div>PHASE: ${phase}</div>
      <div class="clue">${esc(state.world.clueText)}</div>
      <div class="keys">Arrows/WASD move · 1-3 choose toll · R new seed<br>
        @ you · K toll keeper · + gate · ? clue · &lt; home</div>
    </aside>
  </main>
  <div class="log">${esc(state.log)}</div>
  ${cards}${end}
  <footer>Original ASCII art and code, no external asset packs. Toll Pass — every keeper remembers how you paid.</footer>`;
}
