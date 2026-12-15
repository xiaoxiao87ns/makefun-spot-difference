// Non-play screens: title/help, the 24-scene atlas with live thumbnails,
// the scene-clear reward card (lens banked vs spent), the campaign
// settlement audit, and pause. Screen buttons are registered into
// app.screenButtons each frame for the input layer to hit-test.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  var thumbCache = {};
  function thumbScene(id) {
    if (!thumbCache[id]) thumbCache[id] = TT.buildScene(id);
    return thumbCache[id];
  }

  function drawStar(ctx, x, y, r, filled) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      var rr = i % 2 ? r * 0.45 : r;
      var px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (filled) { ctx.fillStyle = '#ffb02e'; ctx.fill(); }
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffb02e'; ctx.stroke();
  }

  function drawStars(ctx, x, y, n, r) {
    for (var i = 0; i < 3; i++) drawStar(ctx, x + i * (r * 2.4), y, r, i < n);
  }

  function regBtn(app, id, x, y, w, h) {
    app.screenButtons.push({ id: id, x: x, y: y, w: w, h: h });
    return { x: x, y: y, w: w, h: h };
  }

  function bigButton(ctx, r, label, sub, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#1c1408'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1c1408';
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 - (sub ? 10 : 0));
    if (sub) {
      ctx.font = '13px Verdana, sans-serif';
      ctx.fillText(sub, r.x + r.w / 2, r.y + r.h / 2 + 15);
    }
  }

  function drawFooter(ctx) {
    ctx.fillStyle = '#241a10';
    ctx.fillRect(0, 672, 1280, 48);
    ctx.fillStyle = '#ffb02e';
    ctx.fillRect(0, 672, 1280, 3);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.fillStyle = '#f5ead6';
    ctx.fillText(TT.COUNTS_LINE, 18, 697);
  }

  function drawSceneThumb(ctx, scene, x, y, w, h) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x, y);
    var s = w / TT.SCENE_W;
    ctx.scale(s, s);
    TT.drawBackground(ctx, scene.zone, scene.meta.zoneIdx);
    for (var i = 0; i < scene.left.length; i++) TT.drawObject(ctx, scene.left[i]);
    ctx.restore();
  }

  function drawTitle(ctx, app) {
    var scene = thumbScene(10);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(0, -40);
    var s = 1280 / TT.SCENE_W;
    ctx.scale(s, s);
    TT.drawBackground(ctx, scene.zone, scene.meta.zoneIdx);
    for (var i = 0; i < scene.left.length; i++) TT.drawObject(ctx, scene.left[i]);
    ctx.restore();
    ctx.fillStyle = 'rgba(16,11,6,0.72)';
    ctx.fillRect(0, 0, 1280, 720);

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 92px Verdana, sans-serif';
    ctx.fillText('TWIN TIDE', 640, 108);
    ctx.font = 'bold 24px Verdana, sans-serif';
    ctx.fillStyle = '#f5ead6';
    ctx.fillText('bank the last find unaided or spend the one lens', 640, 172);
    ctx.font = '17px Verdana, sans-serif';
    ctx.fillStyle = '#cfc0a4';
    ctx.fillText('Two harbor prints, side by side. The right one rides a tide-plate that slides', 640, 208);
    ctx.fillText('after every find - so the flaws move. Click both plates to catch all 8.', 640, 234);

    var totals = TT.campaignTotals(app.campaign);
    var b1 = regBtn(app, 'play', 440, 272, 400, 62);
    bigButton(ctx, b1, totals.cleared > 0 ? 'CONTINUE · SCENE ' + app.nextScene() : 'PLAY', 'click a plate to mark a flaw', '#ffb02e');
    var b2 = regBtn(app, 'atlas', 440, 348, 400, 54);
    bigButton(ctx, b2, 'SCENE ATLAS', totals.cleared + ' of 24 cleared - ' + totals.totalScore + ' pts', '#35d3e8');
    var b3 = regBtn(app, 'settlement', 440, 416, 400, 54);
    bigButton(ctx, b3, 'SETTLEMENT AUDIT', 'totals, accuracy, lens banks', '#e8d9bd');

    // how to play panel
    ctx.fillStyle = 'rgba(30,21,12,0.92)';
    ctx.beginPath(); ctx.roundRect(190, 496, 900, 150, 12); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#6b5f4c'; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.fillStyle = '#ffb02e';
    ctx.fillText('HOW TO PLAY', 214, 522);
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillStyle = '#f5ead6';
    var lines = [
      'Click a flaw on either plate. Found flaws get a numbered ring; REMAIN counts what is left.',
      'ONE lens per scene: spend it to reveal a flaw at +50, or seal the bank - last flaw unaided pays TRIPLE, wrong x80.',
      'Wrong clicks cost -40, plant a fog patch, and jolt the tide-plate. Streaks pay +10 a step.'
    ];
    lines.forEach(function (ln, i) { ctx.fillText(ln, 214, 552 + i * 26); });
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillStyle = '#9c8f78';
    ctx.fillText('Keys: L lens - B bank - Tab next scene - arrows in atlas - Esc/P pause - M mute - F fullscreen', 214, 630);

    drawFooter(ctx);
    ctx.textAlign = 'left';
  }

  function drawAtlas(ctx, app) {
    ctx.fillStyle = '#171008';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillText('SCENE ATLAS', 24, 38);
    var totals = TT.campaignTotals(app.campaign);
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillStyle = '#e8d9bd';
    ctx.fillText(totals.cleared + ' / 24 cleared - ' + totals.totalScore + ' pts - ' + totals.lensBanks + ' lens banked', 24, 70);
    var back = regBtn(app, 'title', 1040, 18, 220, 48);
    bigButton(ctx, back, 'TITLE [Esc]', null, '#e8d9bd');

    var cardW = 299, cardH = 84, gapX = 12, rowStep = 92;
    var x0 = 24, y0 = 96;
    for (var z = 0; z < 6; z++) {
      var ry = y0 + z * rowStep;
      for (var v = 0; v < 4; v++) {
        var id = z * 4 + v + 1;
        var cx = x0 + v * (cardW + gapX);
        var scene = thumbScene(id);
        var entry = app.campaign.scenes[id];
        var sel = app.atlasIndex === id - 1;
        ctx.fillStyle = sel ? '#3a2a14' : '#241a10';
        ctx.beginPath(); ctx.roundRect(cx, ry, cardW, cardH, 8); ctx.fill();
        ctx.lineWidth = sel ? 4 : 2;
        ctx.strokeStyle = sel ? '#ffb02e' : '#6b5f4c'; ctx.stroke();
        drawSceneThumb(ctx, scene, cx + 5, ry + 5, 118, 74);
        ctx.textAlign = 'left';
        ctx.font = 'bold 14px Verdana, sans-serif';
        ctx.fillStyle = '#f5ead6';
        ctx.fillText('S' + id + ' ' + scene.meta.zoneName + ' ' + ['I', 'II', 'III', 'IV'][v], cx + 132, ry + 20);
        ctx.font = '12px Verdana, sans-serif';
        ctx.fillStyle = '#9c8f78';
        ctx.fillText(scene.meta.variant, cx + 132, ry + 40);
        if (entry) {
          drawStars(ctx, cx + 140, ry + 62, entry.stars, 8);
          ctx.font = 'bold 12px Verdana, sans-serif';
          ctx.fillStyle = entry.lensBanked ? '#ffb02e' : '#9c8f78';
          ctx.fillText(entry.score + (entry.lensBanked ? ' BANKED' : ''), cx + 192, ry + 62);
        } else {
          ctx.font = '12px Verdana, sans-serif';
          ctx.fillStyle = '#9c8f78';
          ctx.fillText('not played', cx + 132, ry + 62);
        }
        regBtn(app, 'scene-' + id, cx, ry, cardW, cardH);
      }
    }
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillStyle = '#9c8f78';
    ctx.fillText('Arrow keys move - Enter plays the selected scene - click any card', 24, 660);
    drawFooter(ctx);
    ctx.textAlign = 'left';
  }

  function drawReward(ctx, app) {
    var st = app.state;
    ctx.fillStyle = '#171008';
    ctx.fillRect(0, 0, 1280, 720);
    if (!st) return;
    var scene = st.scene;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.translate(0, -40);
    var s = 1280 / TT.SCENE_W;
    ctx.scale(s, s);
    TT.drawBackground(ctx, scene.zone, scene.meta.zoneIdx);
    for (var i = 0; i < scene.left.length; i++) TT.drawObject(ctx, scene.left[i]);
    ctx.restore();
    ctx.fillStyle = 'rgba(16,11,6,0.66)';
    ctx.fillRect(0, 0, 1280, 720);

    ctx.fillStyle = '#1e150c';
    ctx.beginPath(); ctx.roundRect(290, 60, 700, 560, 16); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffb02e'; ctx.stroke();

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 44px Verdana, sans-serif';
    ctx.fillText('SCENE CLEAR', 640, 104);
    ctx.font = '19px Verdana, sans-serif';
    ctx.fillStyle = '#e8d9bd';
    ctx.fillText(st.meta.name, 640, 140);
    drawStars(ctx, 640 - 48, 178, st.stars, 22);

    ctx.font = 'bold 64px Verdana, sans-serif';
    ctx.fillStyle = '#f5ead6';
    ctx.fillText(String(st.score), 640, 238);

    var L = st.line;
    ctx.font = '18px Verdana, sans-serif';
    ctx.fillStyle = '#cfc0a4';
    var rows = [
      'base ' + L.base + '  (finds x100' + (L.lensFinds ? ', lens find at +50 half' : '') + ')',
      'streak bonus +' + L.streakBonus + '  -  wrong clicks = -' + (L.wrongCost || 0)
    ];
    if (L.bankBonus > 0) rows.push('LENS BANKED: last flaw unaided tripled +' + L.bankBonus);
    var rowsY = 278;
    rows.forEach(function (r, i) { ctx.fillText(r, 640, rowsY + i * 26); });

    var verdictY = rowsY + rows.length * 26 + 20;
    var verdict, vfill;
    if (st.lensBanked) { verdict = 'LENS BANKED UNAIDED - TRIPLE PAID'; vfill = '#ffb02e'; }
    else if (st.line.lensFinds > 0) { verdict = 'LENS SPENT - REVEALED AT HALF SCORE'; vfill = '#35d3e8'; }
    else { verdict = 'LENS UNUSED - NO BANK BONUS'; vfill = '#e8d9bd'; }
    ctx.font = 'bold 21px Verdana, sans-serif';
    ctx.fillStyle = vfill;
    ctx.fillText(verdict, 640, verdictY);

    ctx.font = '14px Verdana, sans-serif';
    ctx.fillStyle = '#9c8f78';
    ctx.fillText('best streak x' + st.bestStreak + '  -  wrong clicks ' + st.wrong + '  -  plate ended at ' + (st.plate >= 0 ? '+' : '') + st.plate, 640, verdictY + 30);

    // the 8 flaws, numbered as found
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = '#ffb02e';
    var flawsY = verdictY + 58;
    ctx.fillText('THE 8 FLAWS YOU CAUGHT', 330, flawsY);
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillStyle = '#f5ead6';
    st.foundOrder.forEach(function (id, idx) {
      var d = null;
      for (var i = 0; i < scene.diffs.length; i++) if (scene.diffs[i].id === id) d = scene.diffs[i];
      var col = idx % 2, row = Math.floor(idx / 2);
      ctx.fillText((idx + 1) + '. ' + d.label, 330 + col * 330, flawsY + 28 + row * 26);
    });

    var nx = regBtn(app, 'next', 340, 556, 280, 54);
    bigButton(ctx, nx, 'NEXT SCENE [Tab]', 'scene ' + ((st.sceneId % 24) + 1) + ' of 24', '#ffb02e');
    var at = regBtn(app, 'atlas', 660, 556, 280, 54);
    bigButton(ctx, at, 'ATLAS', 'all 24 scenes', '#35d3e8');
    ctx.textAlign = 'left';
  }

  function drawSettlement(ctx, app) {
    ctx.fillStyle = '#171008';
    ctx.fillRect(0, 0, 1280, 720);
    var audit = TT.settlement(app.campaign);
    var t = audit.totals;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 36px Verdana, sans-serif';
    ctx.fillText('SETTLEMENT AUDIT', 24, 44);
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillStyle = '#e8d9bd';
    ctx.fillText('Campaign totals from your best run of each scene - every number computed, none decorative.', 24, 76);

    ctx.fillStyle = '#1e150c';
    ctx.beginPath(); ctx.roundRect(24, 100, 560, 470, 12); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#6b5f4c'; ctx.stroke();
    audit.rows.forEach(function (r, i) {
      var y = 140 + i * 48;
      ctx.font = '18px Verdana, sans-serif';
      ctx.fillStyle = '#cfc0a4';
      ctx.fillText(r[0], 48, y);
      ctx.textAlign = 'right';
      ctx.font = 'bold 22px Verdana, sans-serif';
      ctx.fillStyle = '#f5ead6';
      ctx.fillText(r[1], 560, y);
      ctx.textAlign = 'left';
      if (i < audit.rows.length - 1) {
        ctx.strokeStyle = 'rgba(107,95,76,0.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(48, y + 24); ctx.lineTo(560, y + 24); ctx.stroke();
      }
    });

    // per-zone progress bars
    ctx.fillStyle = '#1e150c';
    ctx.beginPath(); ctx.roundRect(616, 100, 640, 470, 12); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#6b5f4c'; ctx.stroke();
    ctx.font = 'bold 19px Verdana, sans-serif';
    ctx.fillStyle = '#ffb02e';
    ctx.fillText('ZONE PROGRESS', 640, 130);
    for (var z = 0; z < 6; z++) {
      var y = 168 + z * 64;
      var ids = [1, 2, 3, 4].map(function (v) { return z * 4 + v; });
      var cleared = ids.filter(function (id) { return app.campaign.scenes[id]; }).length;
      var pts = ids.reduce(function (a, id) { return a + (app.campaign.scenes[id] ? app.campaign.scenes[id].score : 0); }, 0);
      ctx.font = '16px Verdana, sans-serif';
      ctx.fillStyle = '#f5ead6';
      ctx.fillText(TT.ZONES[z].name, 640, y);
      ctx.textAlign = 'right';
      ctx.fillText(cleared + '/4 - ' + pts + ' pts', 1232, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#3a332a';
      ctx.fillRect(640, y + 14, 592, 18);
      ctx.fillStyle = '#ffb02e';
      ctx.fillRect(640, y + 14, 592 * cleared / 4, 18);
      ctx.strokeStyle = '#6b5f4c'; ctx.lineWidth = 1;
      ctx.strokeRect(640, y + 14, 592, 18);
    }
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillStyle = '#9c8f78';
    ctx.fillText('Accuracy = finds / (finds + wrong clicks). Lens banked = sealed with B and cleared unaided.', 640, 556);

    var b1 = regBtn(app, 'title', 24, 592, 260, 54);
    bigButton(ctx, b1, 'TITLE [Esc]', null, '#ffb02e');
    var b2 = regBtn(app, 'atlas', 310, 592, 260, 54);
    bigButton(ctx, b2, 'ATLAS', null, '#35d3e8');
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.fillStyle = '#e8d9bd';
    ctx.fillText(t.totalScore + ' pts - ' + t.cleared + '/24 scenes - ' + t.stars + '/72 stars', 596, 620);

    drawFooter(ctx);
    ctx.textAlign = 'left';
  }

  function drawPause(ctx, app) {
    ctx.fillStyle = 'rgba(10,7,4,0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 54px Verdana, sans-serif';
    ctx.fillText('PAUSED', 640, 240);
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillStyle = '#e8d9bd';
    ctx.fillText('L lens - B bank - Esc/P resume - M mute - F fullscreen', 640, 286);
    var r1 = regBtn(app, 'resume', 440, 330, 400, 56);
    bigButton(ctx, r1, 'RESUME [Esc]', null, '#ffb02e');
    var r2 = regBtn(app, 'restart', 440, 400, 400, 52);
    bigButton(ctx, r2, 'RESTART SCENE', null, '#35d3e8');
    var r3 = regBtn(app, 'atlas', 440, 466, 400, 52);
    bigButton(ctx, r3, 'SCENE ATLAS', null, '#e8d9bd');
    ctx.textAlign = 'left';
  }

  TT.drawScreen = function (ctx, app) {
    app.screenButtons = [];
    if (app.screen === 'title') drawTitle(ctx, app);
    else if (app.screen === 'atlas') drawAtlas(ctx, app);
    else if (app.screen === 'reward') drawReward(ctx, app);
    else if (app.screen === 'settlement') drawSettlement(ctx, app);
    else if (app.screen === 'pause') drawPause(ctx, app);
  };
})(typeof window !== 'undefined' ? window : globalThis);
