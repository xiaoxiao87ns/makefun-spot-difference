// Twin Tide rules: scene state, scoring arithmetic, the sliding tide-plate,
// fog patches, the one-lens spend-or-bank choice, campaign save/load and
// the settlement audit. Every number shown on screen is computed here.
//
// Scoring (printed on the playfield as one arithmetic line):
//   manual find  +100, plus streak bonus min(streak,9) x10
//   lens find    +50 (half of 100, streak untouched), once per scene
//   sealed bank (press B): last find unaided pays +200 extra (base tripled),
//     but wrong clicks then cost -80 and the plate slides harder every find
//   wrong click  -40 (-80 while banked), streak reset, fog, plate jolts
// The right plate nudges after every find and jolts on a wrong click, so
// differences physically move and must be re-scanned.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  TT.TITLE_LINE = 'Twin Tide: bank the last find unaided or spend the one lens · 24 scenes · 8 flaws a scene · 192 hidden differences · 6 harbor zones';
  TT.COUNTS_LINE = '24 scenes · 8 flaws a scene · 192 hidden differences · 6 harbor zones';
  TT.TITLE_COUNTS = { scenes: 24, perScene: 8, total: 192, zones: 6 };

  TT.SCORE = { FIND: 100, WRONG: 40, BANK_WRONG: 80, LENS_FIND: 50, STREAK_STEP: 10, STREAK_CAP: 9, BANK_BONUS: 200 };
  TT.wrongCost = function (st) { return st.banked ? TT.SCORE.BANK_WRONG : TT.SCORE.WRONG; };
  TT.FOG_MS = 3500;
  TT.PLATE_MAX = 30;
  var NUDGES = [10, -8, 12, -6, 14, -10, 8, -12];

  TT.starsFor = function (score) {
    if (score >= 900) return 3;
    if (score >= 620) return 2;
    return 1;
  };

  TT.newSceneState = function (sceneId) {
    var scene = TT.buildScene(sceneId);
    return {
      sceneId: sceneId,
      scene: scene,
      meta: scene.meta,
      found: {},
      foundOrder: [],
      score: 0,
      streak: 0,
      bestStreak: 0,
      wrong: 0,
      finds: 0,
      lensAvailable: true,
      lensSpent: false,
      banked: false,
      lensBanked: false,
      cleared: false,
      stars: 0,
      plate: 0,
      plateShown: 0,
      fogs: [],
      line: { base: 0, streakBonus: 0, bankBonus: 0, wrongCount: 0, wrongCost: 0, lensFinds: 0, manualFinds: 0 },
      lastEvent: null
    };
  };

  TT.remain = function (st) { return st.scene.diffs.length - st.foundOrder.length; };

  TT.settlePlate = function (st) { st.plateShown = st.plate; };

  function nudgePlate(st) {
    // st.finds already includes the find that triggered this nudge, so the
    // first find of a scene uses NUDGES[0].
    var k = Math.max(0, st.finds + st.line.lensFinds - 1);
    var d = NUDGES[Math.min(k, NUDGES.length - 1)];
    // A sealed bank makes the tide run harder: every nudge grows by 6.
    if (st.banked) d += (d >= 0 ? 6 : -6);
    st.plate = Math.max(-TT.PLATE_MAX, Math.min(TT.PLATE_MAX, st.plate + d));
  }

  function joltPlate(st) {
    var d = (st.wrong % 2 === 1) ? 20 : -20;
    st.plate = Math.max(-TT.PLATE_MAX, Math.min(TT.PLATE_MAX, st.plate + d));
  }

  function finishIfClear(st) {
    if (TT.remain(st) === 0 && !st.cleared) {
      st.cleared = true;
      st.stars = TT.starsFor(st.score);
      st.lensBanked = !!st.banked && !st.lensSpent;
    }
  }

  function applyFind(st, diff, viaLens) {
    var pts = 0;
    if (viaLens) {
      st.line.base += TT.SCORE.LENS_FIND;
      st.line.lensFinds++;
      st.lensSpent = true;
      st.lensAvailable = false;
      pts = TT.SCORE.LENS_FIND;
    } else {
      var lastUnaided = TT.remain(st) === 1 && st.banked;
      var bonus = Math.min(st.streak, TT.SCORE.STREAK_CAP) * TT.SCORE.STREAK_STEP;
      st.line.base += TT.SCORE.FIND;
      st.line.streakBonus += bonus;
      st.line.manualFinds++;
      pts = TT.SCORE.FIND + bonus;
      if (lastUnaided) {
        st.line.bankBonus += TT.SCORE.BANK_BONUS;
        pts += TT.SCORE.BANK_BONUS;
      }
      st.streak++;
      if (st.streak > st.bestStreak) st.bestStreak = st.streak;
    }
    st.found[diff.id] = true;
    st.foundOrder.push(diff.id);
    st.finds++;
    st.score += pts;
    nudgePlate(st);
    finishIfClear(st);
    st.lastEvent = { type: viaLens ? 'lens' : 'find', diffId: diff.id, pts: pts };
    return pts;
  }

  // Click on a plate. side 'L'|'R'; x,y in scene coordinates where the
  // right plate's coordinates still include the shown plate offset (the
  // caller passes raw plate-local scene coords; we un-shift here).
  TT.clickAt = function (st, side, x, y, nowMs) {
    if (st.cleared) return { result: 'ignored' };
    var sx = side === 'R' ? x - st.plateShown : x;
    var diff = TT.diffAt(st.scene, side, sx, y);
    if (diff && st.found[diff.id]) return { result: 'already', diff: diff };
    if (diff) {
      var pts = applyFind(st, diff, false);
      return { result: 'find', diff: diff, pts: pts };
    }
    var cost = TT.wrongCost(st);
    st.wrong++;
    st.line.wrongCount++;
    st.line.wrongCost += cost;
    st.score -= cost;
    st.streak = 0;
    st.fogs.push({ side: side, x: sx, y: y, cost: cost, until: (nowMs || 0) + TT.FOG_MS });
    joltPlate(st);
    st.lastEvent = { type: 'wrong', pts: -cost };
    return { result: 'wrong', pts: -cost };
  };

  // Spend the one lens: reveals the first unfound difference at half score.
  TT.useLens = function (st) {
    if (st.cleared || !st.lensAvailable || st.lensSpent || st.banked) return null;
    for (var i = 0; i < st.scene.diffs.length; i++) {
      var d = st.scene.diffs[i];
      if (!st.found[d.id]) {
        var pts = applyFind(st, d, true);
        return { diff: d, pts: pts };
      }
    }
    return null;
  };

  // Seal the bank: locks the lens away unused. Finding the last
  // difference unaided then triples its base (the +200 bank bonus), but
  // wrong clicks cost double and the plate slides harder from now on.
  // Clearing with the lens merely unspent (never sealed) pays no bonus.
  TT.bankLens = function (st) {
    if (st.cleared || st.lensSpent || st.banked) return false;
    st.banked = true;
    st.lensAvailable = false;
    return true;
  };

  TT.lineCheck = function (st) {
    return st.line.base + st.line.streakBonus + st.line.bankBonus -
      (st.line.wrongCost || 0) === st.score;
  };

  // --- campaign -----------------------------------------------------------
  TT.defaultCampaign = function () { return { scenes: {}, version: 1 }; };

  TT.recordClear = function (camp, st) {
    if (!st.cleared) return;
    var prev = camp.scenes[st.sceneId];
    var entry = {
      stars: st.stars,
      score: st.score,
      finds: st.finds,
      wrong: st.wrong,
      bestStreak: st.bestStreak,
      lensBanked: !!st.lensBanked,
      lensSpent: st.line.lensFinds > 0
    };
    if (!prev || entry.score > prev.score) camp.scenes[st.sceneId] = entry;
  };

  TT.campaignTotals = function (camp) {
    var t = { cleared: 0, totalScore: 0, finds: 0, wrong: 0, bestStreak: 0, lensBanks: 0, lensSpends: 0, stars: 0 };
    Object.keys(camp.scenes).forEach(function (k) {
      var e = camp.scenes[k];
      t.cleared++;
      t.totalScore += e.score;
      t.finds += e.finds;
      t.wrong += e.wrong;
      t.stars += e.stars;
      if (e.bestStreak > t.bestStreak) t.bestStreak = e.bestStreak;
      if (e.lensBanked) t.lensBanks++;
      if (e.lensSpent) t.lensSpends++;
    });
    return t;
  };

  TT.settlement = function (camp) {
    var t = TT.campaignTotals(camp);
    var shots = t.finds + t.wrong;
    var acc = shots > 0 ? Math.round((t.finds / shots) * 100) : 0;
    return {
      totals: t,
      accuracy: acc,
      rows: [
        ['Scenes cleared', t.cleared + ' / 24'],
        ['Total score (best runs)', String(t.totalScore)],
        ['Differences found', String(t.finds)],
        ['Wrong clicks', String(t.wrong)],
        ['Accuracy', acc + '%'],
        ['Best streak', String(t.bestStreak)],
        ['Lens banked unaided', String(t.lensBanks)],
        ['Lens spent', String(t.lensSpends)],
        ['Stars earned', t.stars + ' / 72']
      ]
    };
  };

  var SAVE_KEY = 'twin-tide-v1';
  TT.saveCampaign = function (camp, storage) {
    try { storage.setItem(SAVE_KEY, JSON.stringify(camp)); return true; }
    catch (e) { return false; }
  };
  TT.loadCampaign = function (storage) {
    try {
      var raw = storage.getItem(SAVE_KEY);
      if (!raw) return TT.defaultCampaign();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || typeof parsed.scenes !== 'object' || !parsed.scenes) {
        return TT.defaultCampaign();
      }
      var camp = TT.defaultCampaign();
      Object.keys(parsed.scenes).forEach(function (k) {
        var e = parsed.scenes[k];
        var id = parseInt(k, 10);
        if (id >= 1 && id <= 24 && e && typeof e.score === 'number' && typeof e.stars === 'number') {
          camp.scenes[k] = {
            stars: e.stars, score: e.score,
            finds: e.finds || 0, wrong: e.wrong || 0,
            bestStreak: e.bestStreak || 0,
            lensBanked: !!e.lensBanked, lensSpent: !!e.lensSpent
          };
        }
      });
      return camp;
    } catch (e) {
      return TT.defaultCampaign();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
