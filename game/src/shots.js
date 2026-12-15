// Screenshot staging: ?shot=play|atlas|reward|settlement puts the game
// into a composed real state (finds really clicked through the rules,
// campaign really recorded) so every screenshot is a genuine render.
//   1 play       - mid-scene climax: 4 numbered finds, REMAIN 4, lens/bank choice, slid plate
//   2 atlas      - all 24 scenes with progress and stars
//   3 reward     - scene-clear card with the lens banked unaided
//   4 settlement - campaign audit totals
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  function findViaLeft(app, diff) {
    TT.clickAt(app.state, 'L', diff.lx, diff.ly, app.time);
    TT.settlePlate(app.state);
  }

  function stagedCampaign() {
    var camp = TT.defaultCampaign();
    var seeds = [
      [1, 3, 1140, true, 0], [2, 3, 980, true, 1], [3, 2, 760, false, 1],
      [4, 3, 1020, true, 0], [5, 2, 690, false, 2], [6, 3, 1105, true, 0],
      [7, 1, 540, false, 3], [8, 2, 815, true, 1], [9, 3, 960, true, 0]
    ];
    seeds.forEach(function (s) {
      camp.scenes[s[0]] = {
        stars: s[1], score: s[2], finds: 8, wrong: s[4],
        bestStreak: 8, lensBanked: s[3], lensSpent: !s[3]
      };
    });
    return camp;
  }

  TT.stageShot = function (app, shot, seed) {
    app.time = 6000;
    if (shot === 'atlas') {
      app.campaign = stagedCampaign();
      app.atlasIndex = 9;
      app.screen = 'atlas';
      return;
    }
    if (shot === 'settlement') {
      app.campaign = stagedCampaign();
      // richer audit: add a lens-spent run and partial zone progress
      app.campaign.scenes[11] = { stars: 2, score: 720, finds: 8, wrong: 2, bestStreak: 5, lensBanked: false, lensSpent: true };
      app.campaign.scenes[13] = { stars: 3, score: 990, finds: 8, wrong: 0, bestStreak: 8, lensBanked: true, lensSpent: false };
      app.screen = 'settlement';
      return;
    }
    if (shot === 'reward') {
      app.campaign = stagedCampaign();
      app.startScene(10);
      var st = app.state;
      TT.bankLens(st);
      for (var i = 0; i < st.scene.diffs.length; i++) findViaLeft(app, st.scene.diffs[i]);
      TT.recordClear(app.campaign, st);
      app.sceneElapsed = 62000;
      app.screen = 'reward';
      app.rewardAt = 0;
      return;
    }
    // default: play climax on Lantern Festival II (scene 10)
    app.campaign = stagedCampaign();
    app.startScene(10);
    var st2 = app.state;
    for (var j = 0; j < 4; j++) findViaLeft(app, st2.scene.diffs[j]);
    app.sceneElapsed = 47000;
    app.flash = null;
    app.screen = 'play';
  };
})(typeof window !== 'undefined' ? window : globalThis);
