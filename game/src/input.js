// Pointer and keyboard translation into app actions. Canvas is a fixed
// 1280x720 stage scaled by CSS, so pointer coords are mapped through the
// canvas bounding rect.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

  TT.attachInput = function (app) {
    var canvas = app.canvas;
    if (!canvas) return;

    function toStage(ev) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - rect.left) * 1280 / rect.width,
        y: (ev.clientY - rect.top) * 720 / rect.height
      };
    }

    canvas.addEventListener('pointermove', function (ev) {
      var p = toStage(ev);
      if (app.screen === 'play' && app.state) {
        var lay = TT.playLayout();
        var sc = TT.plateToScene(lay, 'L', p.x, p.y) || TT.plateToScene(lay, 'R', p.x, p.y);
        if (sc) {
          var side = TT.plateToScene(lay, 'R', p.x, p.y) ? 'R' : 'L';
          app.hover = { side: side, x: sc.x, y: sc.y };
          return;
        }
      }
      app.hover = null;
    });

    canvas.addEventListener('pointerdown', function (ev) {
      TT.unlockAudio();
      var p = toStage(ev);
      if (app.screen === 'play') {
        var lay = TT.playLayout();
        if (inRect(p.x, p.y, lay.lensBtn)) { app.useLens(); return; }
        if (inRect(p.x, p.y, lay.bankBtn)) { app.bankLens(); return; }
        if (inRect(p.x, p.y, lay.pauseBtn)) { app.togglePause(); return; }
        var scR = TT.plateToScene(lay, 'R', p.x, p.y);
        var scL = TT.plateToScene(lay, 'L', p.x, p.y);
        if (scR) app.onPlateClick('R', scR);
        else if (scL) app.onPlateClick('L', scL);
        return;
      }
      // screen buttons registered by the last render
      for (var i = 0; i < app.screenButtons.length; i++) {
        var b = app.screenButtons[i];
        if (inRect(p.x, p.y, b)) { dispatch(app, b.id); return; }
      }
    });

    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

    window.addEventListener('keydown', function (ev) {
      var k = ev.key;
      var lk = k.length === 1 ? k.toLowerCase() : k;
      if (lk === 'm') { TT.toggleMute(); return; }
      if (lk === 'f') {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
        return;
      }
      if (app.screen === 'play') {
        if (lk === 'l') app.useLens();
        else if (lk === 'b') app.bankLens();
        else if (k === 'Escape' || lk === 'p') app.togglePause();
        else if (k === 'Tab') {
          ev.preventDefault();
          app.startScene((app.state.sceneId % 24) + 1);
        }
      } else if (app.screen === 'pause') {
        if (k === 'Escape' || lk === 'p') app.togglePause();
      } else if (app.screen === 'title') {
        if (k === 'Enter' || k === ' ') { TT.unlockAudio(); app.startScene(app.nextScene()); }
        else if (k === 'Tab') { ev.preventDefault(); app.screen = 'atlas'; }
      } else if (app.screen === 'atlas') {
        if (k === 'Escape') app.screen = 'title';
        else if (k === 'Enter') app.startScene(app.atlasIndex + 1);
        else if (k === 'ArrowRight') { ev.preventDefault(); app.atlasIndex = (app.atlasIndex + 1) % 24; }
        else if (k === 'ArrowLeft') { ev.preventDefault(); app.atlasIndex = (app.atlasIndex + 23) % 24; }
        else if (k === 'ArrowDown') { ev.preventDefault(); app.atlasIndex = Math.min(23, app.atlasIndex + 4); }
        else if (k === 'ArrowUp') { ev.preventDefault(); app.atlasIndex = Math.max(0, app.atlasIndex - 4); }
      } else if (app.screen === 'reward') {
        if (k === 'Tab' || k === 'Enter') {
          ev.preventDefault();
          app.startScene((app.state.sceneId % 24) + 1);
        } else if (k === 'Escape') app.screen = 'atlas';
      } else if (app.screen === 'settlement') {
        if (k === 'Escape') app.screen = 'title';
      }
    });
  };

  function dispatch(app, id) {
    TT.sfx('click');
    if (id === 'play') app.startScene(app.nextScene());
    else if (id === 'atlas') app.screen = 'atlas';
    else if (id === 'settlement') app.screen = 'settlement';
    else if (id === 'title') app.screen = 'title';
    else if (id === 'resume') app.screen = 'play';
    else if (id === 'restart' && app.state) app.startScene(app.state.sceneId);
    else if (id === 'next' && app.state) app.startScene((app.state.sceneId % 24) + 1);
    else if (id.indexOf('scene-') === 0) app.startScene(parseInt(id.slice(6), 10));
  }
})(typeof window !== 'undefined' ? window : globalThis);
