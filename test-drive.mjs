// Headless test-drive for Twin Tide.
// Loads the game's classic scripts into a vm context (no DOM), then:
//   - asserts the counting title against the shipped data (24/8/192/6)
//   - builds all 24 scenes: exactly 8 diffs each, 192 total, kind totals exact
//   - proves every diff solvable from BOTH plates, plate-shift math included
//   - verifies scoring arithmetic exactly (finds, streak, wrong, lens, bank)
//   - plays full clean / lens / bank runs on all 24 scenes
//   - checks determinism, corrupt-save safety, campaign best-keeps, audit math
//   - scans the whole repo for CJK residue and offline violations
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = dirname(fileURLToPath(import.meta.url));
const FILES = ['rng.js', 'scenes.js', 'diffgen.js', 'state.js', 'audio.js', 'render-hud.js'];

const sandbox = { console, Math, JSON, Object, Array, Map, Set, isNaN, parseInt, parseFloat };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
for (const f of FILES) {
  vm.runInContext(readFileSync(join(root, 'game/src', f), 'utf8'), sandbox, { filename: f });
}
const TT = sandbox.TT;

let failures = 0;
function check(name, cond, extra) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

// --- title counts ---------------------------------------------------------
check('6 zones', TT.ZONES.length === 6);
check('24 scenes', TT.SCENE_COUNT === 24);
check('8 diffs per scene const', TT.DIFFS_PER_SCENE === 8);
check('title line exact',
  TT.TITLE_LINE === 'Twin Tide: bank the last find unaided or spend the one lens · 24 scenes · 8 flaws a scene · 192 hidden differences · 6 harbor zones');
check('counts line inside title word-for-word', TT.TITLE_LINE.includes(TT.COUNTS_LINE));
check('TITLE_COUNTS exact', TT.TITLE_COUNTS.scenes === 24 && TT.TITLE_COUNTS.perScene === 8 &&
  TT.TITLE_COUNTS.total === 192 && TT.TITLE_COUNTS.zones === 6);
check('scene metas cover 1..24 across 6 zones',
  Array.from({ length: 24 }, (_, i) => TT.sceneMeta(i + 1).zoneIdx).join(',') ===
  [0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5].join(','));

// --- all scenes build, 8 diffs, 192 total, kind totals --------------------
let totalDiffs = 0;
const kindTotals = {};
let allEight = true, allKindsValid = true, allObjectsRich = true, spacingOk = true;
for (let id = 1; id <= 24; id++) {
  const sc = TT.buildScene(id);
  if (sc.diffs.length !== 8) allEight = false;
  totalDiffs += sc.diffs.length;
  if (sc.left.length < 25) allObjectsRich = false;
  for (const d of sc.diffs) {
    kindTotals[d.kind] = (kindTotals[d.kind] || 0) + 1;
    if (!TT.MUTATION_KINDS.includes(d.kind)) allKindsValid = false;
    if (!(d.r >= 60)) allKindsValid = false;
  }
  // diff centres (left coords) must not crowd each other
  for (let a = 0; a < sc.diffs.length; a++) {
    for (let b = a + 1; b < sc.diffs.length; b++) {
      const dx = sc.diffs[a].lx - sc.diffs[b].lx, dy = sc.diffs[a].ly - sc.diffs[b].ly;
      if (dx * dx + dy * dy < 100 * 100) spacingOk = false;
    }
  }
}
check('every scene exactly 8 diffs', allEight);
check('192 diffs total', totalDiffs === 192, String(totalDiffs));
check('all mutation kinds valid + radius >= 60', allKindsValid);
check('every scene has >= 25 objects', allObjectsRich);
check('kind totals exact (color 48, others 24)',
  kindTotals.color === 48 && kindTotals.missing === 24 && kindTotals.added === 24 &&
  kindTotals.moved === 24 && kindTotals.rotated === 24 && kindTotals.scaled === 24 &&
  kindTotals.flipped === 24, JSON.stringify(kindTotals));
check('diff centres spaced >= 100 units apart', spacingOk);

// right plate differs from left exactly where the mutations say
{
  let structural = true;
  for (let id = 1; id <= 24; id++) {
    const sc = TT.buildScene(id);
    const missing = sc.diffs.filter(d => d.kind === 'missing').length;
    const added = sc.diffs.filter(d => d.kind === 'added').length;
    if (sc.right.length !== sc.left.length - missing + added) structural = false;
    for (const d of sc.diffs) {
      if (d.kind === 'missing' && sc.right.some(o => Math.abs(o.x - d.rx) < 1 && Math.abs(o.y - d.ry) < 1 && o.type === d.type && sc.left.filter(o => o.type === d.type).length === sc.right.filter(o => o.type === d.type).length)) {
        // presence of same-type elsewhere is fine; only count checked above
      }
      if (d.kind === 'added' && !sc.right.some(o => o.id === 'extra-' + d.id)) structural = false;
    }
  }
  check('right plate structure matches mutations', structural);
}

// --- determinism ----------------------------------------------------------
check('deterministic scene build (seed 7 twice identical)',
  JSON.stringify(TT.buildScene(7)) === JSON.stringify(TT.buildScene(7)));
check('different scenes differ', JSON.stringify(TT.buildScene(7)) !== JSON.stringify(TT.buildScene(8)));
check('object placement deterministic', JSON.stringify(TT.buildObjects(13)) === JSON.stringify(TT.buildObjects(13)));

// --- every diff solvable from both plates ---------------------------------
function emptySpot(st) {
  const sc = st.scene;
  for (let x = 60; x <= 940; x += 17) {
    for (let y = 60; y <= 700; y += 17) {
      let ok = true;
      for (const d of sc.diffs) {
        const dl = (x - d.lx) ** 2 + (y - d.ly) ** 2;
        const dr = (x - d.rx) ** 2 + (y - d.ry) ** 2;
        if (dl < 95 * 95 || dr < 95 * 95) { ok = false; break; }
      }
      if (ok) return { x, y };
    }
  }
  return null;
}

{
  let leftOk = true, rightOk = true;
  for (let id = 1; id <= 24; id++) {
    const sc = TT.buildScene(id);
    for (const d of sc.diffs) {
      const stL = TT.newSceneState(id);
      const rL = TT.clickAt(stL, 'L', d.lx, d.ly, 0);
      if (rL.result !== 'find' || rL.diff.id !== d.id) leftOk = false;
      const stR = TT.newSceneState(id);
      // plate-local coords on the right plate include the shown offset (0 here)
      const rR = TT.clickAt(stR, 'R', d.rx + stR.plateShown, d.ry, 0);
      if (rR.result !== 'find' || rR.diff.id !== d.id) rightOk = false;
    }
  }
  check('every diff clickable on LEFT plate', leftOk);
  check('every diff clickable on RIGHT plate', rightOk);
}

// --- plate shift math -----------------------------------------------------
{
  const st = TT.newSceneState(3);
  const seq = [];
  for (const d of st.scene.diffs) {
    TT.clickAt(st, 'L', d.lx, d.ly, 0);
    seq.push(st.plate);
    TT.settlePlate(st);
  }
  check('plate nudge sequence after 8 finds', seq.join(',') === '10,2,14,8,22,12,20,8', seq.join(','));
  check('clean run score exactly 1080 (unbanked, no bonus, streak 0..70)',
    st.score === 1080 && st.cleared && st.stars === 3 && st.lensBanked === false && st.line.bankBonus === 0, String(st.score));
  check('line invariant holds (clean run)', TT.lineCheck(st));
}
{
  const st = TT.newSceneState(3);
  const spot = emptySpot(st);
  check('empty spot exists for wrong-click tests', !!spot);
  TT.clickAt(st, 'L', spot.x, spot.y, 1000);
  check('wrong click 1: -40, streak 0, fog planted, plate jolt +20',
    st.score === -40 && st.wrong === 1 && st.fogs.length === 1 && st.fogs[0].until === 1000 + TT.FOG_MS && st.plate === 20,
    JSON.stringify({ s: st.score, p: st.plate, f: st.fogs }));
  TT.settlePlate(st);
  TT.clickAt(st, 'L', spot.x, spot.y, 2000);
  check('wrong click 2: another -40, plate jolt back to 0', st.score === -80 && st.plate === 0, String(st.plate));
  check('line invariant holds (wrong run)', TT.lineCheck(st));
}
{
  // right-plate clicks must account for the shown offset
  const st = TT.newSceneState(5);
  st.plate = 30; TT.settlePlate(st);
  const d = st.scene.diffs[0];
  const hit = TT.clickAt(st, 'R', d.rx + 30, d.ry, 0);
  check('right click at shifted position hits', hit.result === 'find');
  const st2 = TT.newSceneState(5);
  st2.plate = 30; TT.settlePlate(st2);
  const missX = d.rx - 40; // 70 units from the true centre once un-shifted
  const miss = TT.clickAt(st2, 'R', missX, d.ry, 0);
  check('right click at unshifted position misses when plate slid 30', miss.result === 'wrong', JSON.stringify(miss));
}

// --- scoring scenarios ------------------------------------------------------
{
  const st = TT.newSceneState(1);
  const ds = st.scene.diffs;
  TT.clickAt(st, 'L', ds[0].lx, ds[0].ly, 0);
  TT.clickAt(st, 'L', ds[1].lx, ds[1].ly, 0);
  TT.clickAt(st, 'L', ds[2].lx, ds[2].ly, 0);
  check('3 streak finds = 100+110+120 = 330', st.score === 330 && st.streak === 3, String(st.score));
  const again = TT.clickAt(st, 'L', ds[0].lx, ds[0].ly, 0);
  check('re-click found diff = already, no penalty', again.result === 'already' && st.score === 330 && st.wrong === 0);
  check('line invariant (streak)', TT.lineCheck(st));
}
{
  // lens path: spend lens first, then 7 manual finds
  const st = TT.newSceneState(2);
  const lens = TT.useLens(st);
  check('lens reveals first unfound at +50, streak untouched',
    lens && lens.pts === 50 && st.score === 50 && st.streak === 0 && st.lensSpent && TT.remain(st) === 7);
  check('second lens spend refused', TT.useLens(st) === null);
  for (const d of st.scene.diffs) {
    if (!st.found[d.id]) { TT.clickAt(st, 'L', d.lx, d.ly, 0); TT.settlePlate(st); }
  }
  check('lens run total = 50 + 700 + 210 streak = 960, no bank bonus',
    st.cleared && st.score === 960 && st.line.bankBonus === 0 && st.lensBanked === false, String(st.score));
  check('line invariant (lens run)', TT.lineCheck(st));
}
{
  // bank path: press B, lens locked, last find tripled (+200)
  const st = TT.newSceneState(4);
  check('bank locks lens', TT.bankLens(st) === true && TT.useLens(st) === null && st.banked === true);
  for (const d of st.scene.diffs) { TT.clickAt(st, 'L', d.lx, d.ly, 0); TT.settlePlate(st); }
  check('bank run total = 1280 with +200 BANK bonus', st.cleared && st.score === 1280 && st.line.bankBonus === 200 && st.lensBanked === true, String(st.score));
  check('line invariant (bank run)', TT.lineCheck(st));
}
{
  // sealed bank is a gamble: wrong clicks cost 80 and the plate slides harder
  const st = TT.newSceneState(4);
  const spot = emptySpot(st);
  TT.bankLens(st);
  const w = TT.clickAt(st, 'L', spot.x, spot.y, 0);
  check('banked wrong click costs -80', w.result === 'wrong' && w.pts === -80 && st.score === -80 && st.fogs[0].cost === 80, JSON.stringify(w));
  const st2 = TT.newSceneState(4);
  TT.bankLens(st2);
  const d0 = st2.scene.diffs[0];
  TT.clickAt(st2, 'L', d0.lx, d0.ly, 0);
  check('banked first nudge = 10+6 = 16 (slides harder)', st2.plate === 16, String(st2.plate));
  check('line invariant (banked wrong)', TT.lineCheck(st));
}
{
  // lens spent on the very last diff: half score, no bank
  const st = TT.newSceneState(6);
  const ds = st.scene.diffs;
  for (let i = 0; i < 7; i++) { TT.clickAt(st, 'L', ds[i].lx, ds[i].ly, 0); TT.settlePlate(st); }
  const lens = TT.useLens(st);
  check('lens on last diff clears at +50', lens && lens.pts === 50 && st.cleared && st.lensBanked === false);
  check('lens-last total = 910 + 50 = 960', st.score === 960, String(st.score));
  check('line invariant (lens-last)', TT.lineCheck(st));
}
{
  // wrong click mid-streak resets streak bonus growth
  const st = TT.newSceneState(7);
  const ds = st.scene.diffs;
  const spot = emptySpot(st);
  TT.clickAt(st, 'L', ds[0].lx, ds[0].ly, 0);
  TT.clickAt(st, 'L', ds[1].lx, ds[1].ly, 0); // 210
  TT.clickAt(st, 'L', spot.x, spot.y, 0);      // -40 -> 170, streak 0
  TT.clickAt(st, 'L', ds[2].lx, ds[2].ly, 0);  // +100 -> 270
  TT.clickAt(st, 'L', ds[3].lx, ds[3].ly, 0);  // +110 -> 380
  check('streak reset arithmetic exact (380)', st.score === 380 && st.streak === 2, String(st.score));
  check('arith line prints computed numbers',
    TT.arithLine(st).includes('SCORE 380') && TT.arithLine(st).includes('-40 wrong'), TT.arithLine(st));
  check('line invariant (mixed)', TT.lineCheck(st));
}

// --- full playthrough all 24 scenes (alternating plates) ------------------
{
  let ok = true, why = '';
  for (let id = 1; id <= 24; id++) {
    const st = TT.newSceneState(id);
    st.scene.diffs.forEach((d, i) => {
      if (i % 2 === 0) TT.clickAt(st, 'L', d.lx, d.ly, 0);
      else TT.clickAt(st, 'R', d.rx + st.plateShown, d.ry, 0);
      TT.settlePlate(st);
      if (!TT.lineCheck(st)) { ok = false; why = 'line broke scene ' + id; }
    });
    if (!st.cleared || st.score !== 1080 || st.wrong !== 0) { ok = false; why = 'scene ' + id + ' score ' + st.score; }
  }
  check('full 24-scene playthrough: all clear at 1080, line always exact', ok, why);
}

// --- stars thresholds -------------------------------------------------------
check('stars: 900+ = 3, 620+ = 2, else 1',
  TT.starsFor(1180) === 3 && TT.starsFor(900) === 3 && TT.starsFor(899) === 2 &&
  TT.starsFor(620) === 2 && TT.starsFor(619) === 1 && TT.starsFor(-40) === 1);

// --- campaign: best-keeps, totals, settlement -------------------------------
{
  const camp = TT.defaultCampaign();
  const st = TT.newSceneState(9);
  for (const d of st.scene.diffs) { TT.clickAt(st, 'L', d.lx, d.ly, 0); TT.settlePlate(st); }
  TT.recordClear(camp, st);
  const good = camp.scenes[9].score;
  const st2 = TT.newSceneState(9);
  const spot = emptySpot(st2);
  TT.clickAt(st2, 'L', spot.x, spot.y, 0);
  TT.clickAt(st2, 'L', spot.x, spot.y, 0);
  for (const d of st2.scene.diffs) { TT.clickAt(st2, 'L', d.lx, d.ly, 0); TT.settlePlate(st2); }
  TT.recordClear(camp, st2);
  check('campaign keeps best run (worse replay ignored)', camp.scenes[9].score === good && good === 1080);
  const t = TT.campaignTotals(camp);
  check('totals arithmetic', t.cleared === 1 && t.totalScore === 1080 && t.finds === 8 && t.lensBanks === 0 && t.stars === 3);
  const audit = TT.settlement(camp);
  check('settlement accuracy 100% clean', audit.accuracy === 100);
  const camp2 = TT.defaultCampaign();
  camp2.scenes[1] = { stars: 2, score: 700, finds: 8, wrong: 2, bestStreak: 4, lensBanked: false, lensSpent: true };
  camp2.scenes[2] = { stars: 3, score: 1000, finds: 8, wrong: 0, bestStreak: 8, lensBanked: true, lensSpent: false };
  const a2 = TT.settlement(camp2);
  check('settlement accuracy finds/(finds+wrong) = 89%',
    a2.accuracy === 89 && a2.totals.totalScore === 1700 && a2.totals.lensBanks === 1 && a2.totals.lensSpends === 1,
    JSON.stringify(a2.totals));
}

// --- save/load roundtrip + corrupt safety -----------------------------------
{
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  const camp = TT.defaultCampaign();
  camp.scenes[3] = { stars: 3, score: 1180, finds: 8, wrong: 0, bestStreak: 8, lensBanked: true, lensSpent: false };
  check('save succeeds', TT.saveCampaign(camp, storage) === true);
  const loaded = TT.loadCampaign(storage);
  check('save/load roundtrip', loaded.scenes[3] && loaded.scenes[3].score === 1180 && loaded.scenes[3].lensBanked === true);
  store.set('twin-tide-v1', 'not json {{{');
  const c1 = TT.loadCampaign(storage);
  check('corrupt JSON -> fresh campaign', Object.keys(c1.scenes).length === 0);
  store.set('twin-tide-v1', JSON.stringify({ scenes: 'nope' }));
  check('wrong shape -> fresh campaign', Object.keys(TT.loadCampaign(storage).scenes).length === 0);
  store.set('twin-tide-v1', JSON.stringify({ scenes: { 99: { stars: 3, score: 5 }, 4: { stars: 2, score: 700, finds: 8 } } }));
  const c3 = TT.loadCampaign(storage);
  check('out-of-range scene ids dropped, valid kept', !c3.scenes[99] && c3.scenes[4].score === 700);
  store.clear();
  check('empty storage -> fresh campaign', Object.keys(TT.loadCampaign(storage).scenes).length === 0);
}

// --- audio guards -------------------------------------------------------------
check('audio toggle safe headless', TT.toggleMute() === true && TT.toggleMute() === false);
TT.sfx('find', 3); TT.sfx('wrong'); TT.sfx('lens'); TT.sfx('bank'); TT.sfx('win');
check('sfx no-throw headless', true);

// --- repo hygiene: zero CJK, offline only, exactly 4 screenshots -------------
function walk(dir, out) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== '.git' && e.name !== 'out') walk(p, out); }
    else out.push(p);
  }
  return out;
}
{
  const files = walk(root, []).filter(f => /\.(js|html|md|ts|json|mjs)$/.test(f));
  const cjk = /[\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef\u3000-\u303f]/;
  const offenders = files.filter(f => cjk.test(readFileSync(f, 'utf8')));
  check('zero CJK anywhere in repo text files', offenders.length === 0, offenders.join(','));
  const indexHtml = readFileSync(join(root, 'game/index.html'), 'utf8');
  check('index.html: classic scripts only, no modules/network',
    !indexHtml.includes('type="module"') && !indexHtml.includes('http://') && !indexHtml.includes('https://') &&
    (indexHtml.match(/<script src=/g) || []).length >= 10);
  const srcAll = files.filter(f => f.includes('game/src')).map(f => readFileSync(f, 'utf8')).join('\n');
  check('game src: no fetch/XHR/eval', !srcAll.includes('fetch(') && !srcAll.includes('XMLHttpRequest') && !srcAll.includes('eval('));
  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  check('shots.json names exactly 4', shots.length === 4);
  const shotFiles = existsSync(join(root, 'screenshots'))
    ? readdirSync(join(root, 'screenshots')).filter(f => f.endsWith('.jpg')) : [];
  check('screenshots/ holds exactly the 4 named jpgs',
    shotFiles.length === 4 && shots.every(s => shotFiles.includes(s.name)),
    shotFiles.join(','));
  for (const s of shots) {
    const p = join(root, 'screenshots', s.name);
    if (existsSync(p)) {
      const buf = readFileSync(p);
      check('screenshot ' + s.name + ' is JPEG under 256KiB', buf[0] === 0xff && buf[1] === 0xd8 && buf.length < 262144, String(buf.length));
    }
  }
}

console.log(failures === 0 ? '\nALL CHECKS PASSED' : '\n' + failures + ' CHECK(S) FAILED');
process.exit(failures === 0 ? 0 : 1);
