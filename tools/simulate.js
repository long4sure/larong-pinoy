/* tools/simulate.js - plays many bot runs without drawing, to check balance.
 *   node simulate.js --runs 12 --jobs 4 */
'use strict';
const { options, launch, openGame } = require('./browser');
const opt = options({ game: 'survivor-arena', runs: 12, jobs: 4, size: '1080x1920', seed: 'sim', limit: 420 });

async function run(browser, seed) {
  const [width, height] = opt.size.split('x').map(Number);
  const page = await openGame(browser, { game: opt.game, width, height, params: { bot: '1', seed } });
  const r = await page.evaluate((limit) => {
    const app = window.__arcade, play = app.scenes.stack[0];
    if (play.report) { // game supplies its own summary line
      while (play.t < limit && !play.overShown) app.step(1, false);
      return { gameOver: !!play.overShown, t: play.t, line: play.report() };
    }
    const hpAt = {};
    let cards = 0, was = null, minHp = 1, bossAt = 0, bossDown = 0, peak = 0;
    for (let i = 0; i < limit * 60 && !play.overShown; i++) {
      app.step(1, false);
      if (app.scenes.top !== was) { if (app.scenes.stack.length > 1 && !play.dead) cards++; was = app.scenes.top; }
      peak = Math.max(peak, play.world.get('enemies').length);
      if (play.boss && !bossAt) bossAt = play.t;
      if (bossAt && !play.boss && !bossDown && !play.dead) bossDown = play.t;
      const m = Math.floor(play.t / 30) * 30;
      hpAt[m] = Math.min(hpAt[m] ?? 999, Math.round((play.player.hp / play.stats.maxHp) * 100));
    }
    return { died: play.dead, gameOver: !!play.overShown, t: play.t, level: play.level, wave: play.waveNo, kills: play.kills, cards, peak, bossDown, score: Math.floor(play.score), hpAt, build: Object.entries(play.levels).map((e) => e.join('')).join(' ') };
  }, opt.limit);
  r.problems = page.problems;
  await page.close();
  return { seed, ...r };
}

(async () => {
  const seeds = Array.from({ length: opt.runs }, (_, i) => opt.seed + (i + 1));
  const results = [];
  await Promise.all(Array.from({ length: Math.min(opt.jobs, opt.runs) }, async () => {
    const browser = await launch(); // one process each, so runs really are parallel
    try { while (seeds.length) results.push(await run(browser, seeds.shift())); } finally { await browser.close(); }
  }));
  results.sort((a, b) => a.t - b.t);
  for (const r of results) {
    if (r.line) { console.log(`${r.seed.padEnd(8)} ${r.gameOver ? 'died' : 'ALIVE'} ${r.t.toFixed(0).padStart(4)}s  ${r.line}`); continue; }
    console.log(`${r.seed.padEnd(8)} ${r.gameOver ? 'died' : 'ALIVE'} ${r.t.toFixed(0).padStart(4)}s  wave ${r.wave}  lv ${r.level}  cards ${r.cards}  kills ${r.kills}  peak ${r.peak}  boss ${r.bossDown ? 'down@' + r.bossDown.toFixed(0) : '-'}  score ${r.score}\n         lowest hp% per 30s ${JSON.stringify(r.hpAt)}  ${r.build}`);
  }
  const mid = results[Math.floor(results.length / 2)].t;
  const bins = {}; // how the runs spread out, in 30s buckets
  for (const r of results) { const b = Math.floor(r.t / 30) * 30; bins[b] = (bins[b] || 0) + 1; }
  console.log('');
  for (const b in bins) console.log(`  ${String(b).padStart(3)}-${Number(b) + 30}s ${'#'.repeat(bins[b])} ${bins[b]}`);
  const problems = results.flatMap((r) => r.problems);
  console.log(`\nmedian ${mid.toFixed(0)}s, survived 3:00 in ${results.filter((r) => r.t >= 180).length}/${results.length}, console problems: ${problems.length}`);
  for (const p of new Set(problems)) console.log('  ' + p);
  if (problems.length) process.exitCode = 1;
})().catch((e) => { console.error(e.message); process.exit(1); });
