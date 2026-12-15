// Twin Tide controller: screen flow, the render loop, plate animation,
// fog expiry, and wiring the rules (state.js) to the views. Rules live in
// state.js; this file only drives.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  var app = {
    canvas: null, ctx: null, time: 0, lastTs: 0,
    screen: 'title', prevScreen: 'play',
    campaign: TT.defaultCampaign(),
    state: null,
    hover: null,
    flash: null,
    lensMarkerId: null,
    lensPulseUntil: 0,
    wrongFlashUntil: 0,
    wrongAt: 0,
    rewardAt: 0,
    sceneElapsed: 0,
    atlasIndex: 0,
    screenButtons: [],
    bursts: [],
    storage: null
  };
  TT.app = app;

  try { app.storage = (typeof localStorage !== 'undefined') ? localStorage : null; } catch (e) { app.storage = null; }
  if (app.storage) app.campaign = TT.loadCampaign(app.storage);

  app.nextScene = function () {
    for (var id = 1; id <= 24; id++) {
      if (!app.campaign.scenes[id]) return id;
    }
    return 1;
  };

  app.startScene = function (sceneId) {
    app.state = TT.newSceneState(sceneId);
    app.sceneElapsed = 0;
    app.screen = 'play';
    app.hover = null;
    app.flash = null;
    app.lensMarkerId = null;
    app.lensPulseUntil = 0;
    app.bursts = [];
    app.rewardAt = 0;
    app.atlasIndex = sceneId - 1;
  };

  function finishClear() {
    TT.recordClear(app.campaign, app.state);
    if (app.storage) TT.saveCampaign(app.campaign, app.storage);
    TT.sfx('win');
    app.rewardAt = app.time + 750;
  }

  app.onPlateClick = function (side, sc) {
    var st = app.state;
    if (!st || app.screen !== 'play') return;
    var res = TT.clickAt(st, side, sc.x, sc.y, app.time);
    if (res.result === 'find') {
      TT.sfx('find', st.streak);
      app.flash = { diff: res.diff, until: app.time + 450 };
      app.bursts.push({ side: side, x: sc.x, y: sc.y, t0: app.time, color: '#ffb02e' });
      if (st.cleared) finishClear();
    } else if (res.result === 'wrong') {
      TT.sfx('wrong');
      app.wrongFlashUntil = app.time + 500;
      app.wrongAt = app.time;
    } else if (res.result === 'already') {
      TT.sfx('already');
    }
  };

  app.useLens = function () {
    var st = app.state;
    if (!st || app.screen !== 'play') return;
    var res = TT.useLens(st);
    if (!res) return;
    app.lensMarkerId = res.diff.id;
    app.lensPulseUntil = app.time + 700;
    app.flash = { diff: res.diff, until: app.time + 450 };
    app.bursts.push({ side: 'L', x: res.diff.lx, y: res.diff.ly, t0: app.time, color: '#35d3e8' });
    app.bursts.push({ side: 'R', x: res.diff.rx + st.plateShown, y: res.diff.ry, t0: app.time, color: '#35d3e8' });
    TT.sfx('lens');
    if (st.cleared) finishClear();
  };

  app.bankLens = function () {
    var st = app.state;
    if (!st || app.screen !== 'play') return;
    if (TT.bankLens(st)) TT.sfx('bank');
  };

  app.togglePause = function () {
    if (app.screen === 'play') {
      app.prevScreen = 'play';
      app.screen = 'pause';
    } else if (app.screen === 'pause') {
      app.screen = 'play';
    }
  };

  function render() {
    var ctx = app.ctx;
    if (app.screen === 'play' || app.screen === 'pause') {
      TT.drawPlates(ctx, app);
      TT.drawHud(ctx, app);
      if (app.screen === 'pause') TT.drawScreen(ctx, app);
      else app.screenButtons = [];
    } else {
      TT.drawScreen(ctx, app);
    }
  }

  function frame(ts) {
    var dt = app.lastTs ? Math.min(100, ts - app.lastTs) : 16;
    app.lastTs = ts;
    app.time += dt;
    var st = app.state;
    if (st) {
      // elapsed hunt clock (visual only, no time limit): runs while the
      // scene is live, holds still in pause and once cleared
      if (app.screen === 'play' && !st.cleared) app.sceneElapsed += dt;
      // plate slide animation (visual only; logic uses the target offset)
      st.plateShown += (st.plate - st.plateShown) * Math.min(1, dt / 90);
      if (Math.abs(st.plate - st.plateShown) < 0.05) st.plateShown = st.plate;
      if (st.fogs.length) st.fogs = st.fogs.filter(function (f) { return f.until > app.time; });
      if (app.bursts.length) app.bursts = app.bursts.filter(function (b) { return app.time - b.t0 < 480; });
    }
    if (app.rewardAt && app.time >= app.rewardAt && app.screen === 'play') {
      app.rewardAt = 0;
      app.screen = 'reward';
    }
    render();
    requestAnimationFrame(frame);
  }

  function init() {
    var canvas = document.getElementById('game');
    if (!canvas) return;
    app.canvas = canvas;
    app.ctx = canvas.getContext('2d');

    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    if (shot && TT.stageShot) {
      TT.stageShot(app, shot, parseInt(params.get('seed') || '11', 10) || 11);
    }

    if (TT.attachInput) TT.attachInput(app);
    requestAnimationFrame(frame);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
