// Playfield layout and plate rendering: the two near-identical pictures
// side by side (each ~44% of frame width), numbered found markers, fog
// patches, hover ring, and the tide-plate shift indicator. The right
// plate's whole scene is translated by the shown plate offset, so every
// difference physically moves with the plate.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  TT.playLayout = function () {
    var pw = 560, ph = 430, y = 106;
    return {
      scale: pw / TT.SCENE_W,
      left: { x: 64, y: y, w: pw, h: ph },
      right: { x: 656, y: y, w: pw, h: ph },
      topBar: { x: 0, y: 0, w: 1280, h: 96 },
      arith: { x: 16, y: 544, w: 1248, h: 52 },
      choices: { x: 16, y: 602, w: 1248, h: 64 },
      footer: { x: 0, y: 672, w: 1280, h: 48 },
      lensBtn: { x: 330, y: 608, w: 300, h: 54 },
      bankBtn: { x: 650, y: 608, w: 300, h: 54 },
      pauseBtn: { x: 1090, y: 608, w: 150, h: 54 }
    };
  };

  TT.plateToScene = function (lay, side, px, py) {
    var r = side === 'R' ? lay.right : lay.left;
    if (px < r.x || px > r.x + r.w || py < r.y || py > r.y + r.h) return null;
    return { x: (px - r.x) / lay.scale, y: (py - r.y) / lay.scale };
  };

  function drawMarker(ctx, cx, cy, num, viaLens, pulse) {
    var r = 21 + (pulse ? pulse * 10 : 0);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = viaLens ? 'rgba(53,211,232,0.92)' : 'rgba(255,176,46,0.94)';
    ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#1c1408'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
    ctx.lineWidth = 2; ctx.strokeStyle = viaLens ? '#35d3e8' : '#ffb02e'; ctx.stroke();
    ctx.fillStyle = '#1c1408';
    ctx.font = 'bold 21px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(num), cx, cy + 1);
    ctx.restore();
  }

  function drawPlateScene(ctx, lay, rect, scene, side, plateShown, shake) {
    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
    ctx.translate(rect.x, rect.y);
    ctx.scale(lay.scale, lay.scale);
    if (side === 'R') ctx.translate(plateShown + (shake || 0), 0);
    TT.drawBackground(ctx, scene.zone, scene.meta.zoneIdx, scene.meta.variantIdx);
    var objs = side === 'R' ? scene.right : scene.left;
    for (var i = 0; i < objs.length; i++) TT.drawObject(ctx, objs[i]);
    ctx.restore();
  }

  TT.drawPlates = function (ctx, app) {
    var lay = TT.playLayout();
    var st = app.state;
    if (!st) return;
    var scene = st.scene;

    ctx.fillStyle = '#171008';
    ctx.fillRect(0, 0, 1280, 720);

    // wrong-click shake: 320ms, 3 damped oscillations on the tide plate
    var shake = 0;
    if (app.wrongAt && app.time - app.wrongAt < 320) {
      var sa = (app.time - app.wrongAt) / 320;
      shake = Math.sin(sa * Math.PI * 3) * (1 - sa) * 9;
    }
    drawPlateScene(ctx, lay, lay.left, scene, 'L', 0);
    drawPlateScene(ctx, lay, lay.right, scene, 'R', st.plateShown, shake);

    // frames + labels
    [lay.left, lay.right].forEach(function (r, i) {
      ctx.lineWidth = 5; ctx.strokeStyle = i === 0 ? '#35d3e8' : '#ffb02e';
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    });
    ctx.font = 'bold 17px Verdana, sans-serif'; ctx.textBaseline = 'middle';
    // plate header strips inside each frame: label left, and on the right
    // plate the sliding block on its rail showing the live plate offset
    function plateStrip(rect, label, color, isRight) {
      ctx.fillStyle = 'rgba(18,12,6,0.90)';
      ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, 32);
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.fillText(label, rect.x + 14, rect.y + 20);
      if (isRight) {
        var trackX = rect.x + rect.w - 230, trackW = 210, trackY = rect.y + 19;
        ctx.strokeStyle = 'rgba(255,176,46,0.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(trackX, trackY); ctx.lineTo(trackX + trackW, trackY); ctx.stroke();
        var bx = trackX + trackW / 2 + (st.plateShown / TT.PLATE_MAX) * (trackW / 2 - 14);
        ctx.fillStyle = '#ffb02e';
        ctx.fillRect(bx - 13, trackY - 8, 26, 16);
        ctx.fillStyle = '#1c1408';
        ctx.font = 'bold 11px Verdana, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(Math.round(st.plateShown) >= 0 ? '>' : '<', bx, trackY + 1);
        ctx.textAlign = 'left';
        ctx.font = 'bold 17px Verdana, sans-serif';
        ctx.fillStyle = '#ffb02e';
        ctx.fillText('B · TIDE PLATE ' + (st.plateShown >= 0 ? '+' : '') + Math.round(st.plateShown), rect.x + 14, rect.y + 20);
      }
    }
    plateStrip(lay.left, 'A · PRINT', '#35d3e8', false);
    plateStrip(lay.right, 'B · TIDE PLATE', '#ffb02e', true);

    // found markers, numbered in find order
    st.foundOrder.forEach(function (id, idx) {
      var d = null;
      for (var i = 0; i < scene.diffs.length; i++) if (scene.diffs[i].id === id) d = scene.diffs[i];
      if (!d) return;
      var viaLens = app.lensMarkerId === id;
      var pulse = 0;
      if (app.lensPulseUntil && app.time < app.lensPulseUntil && viaLens) {
        pulse = (app.lensPulseUntil - app.time) / 700;
      }
      // find pop: newest marker swells and settles over the 450ms flash
      if (idx === st.foundOrder.length - 1 && app.flash && app.time < app.flash.until) {
        var ageMs = 450 - (app.flash.until - app.time);
        var pop = Math.sin(Math.min(1, Math.max(0, ageMs / 450)) * Math.PI) * 1.3;
        if (pop > pulse) pulse = pop;
      }
      drawMarker(ctx,
        lay.left.x + d.lx * lay.scale, lay.left.y + d.ly * lay.scale,
        idx + 1, viaLens, pulse);
      drawMarker(ctx,
        lay.right.x + (d.rx + st.plateShown) * lay.scale, lay.right.y + d.ry * lay.scale,
        idx + 1, viaLens, pulse);
    });

    // fog patches from wrong clicks (visual cover for a few seconds)
    st.fogs.forEach(function (f) {
      if (f.until <= app.time) return;
      var remainMs = f.until - app.time;
      var alpha = Math.min(0.88, remainMs / TT.FOG_MS + 0.35);
      var rect = f.side === 'R' ? lay.right : lay.left;
      var cx = rect.x + (f.x + (f.side === 'R' ? st.plateShown : 0)) * lay.scale;
      var cy = rect.y + f.y * lay.scale;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#9aa5ad';
      var blobs = [[0, 0, 46], [-40, 12, 32], [42, 10, 34], [-18, -22, 30], [24, -18, 28]];
      blobs.forEach(function (b) {
        ctx.beginPath(); ctx.arc(cx + b[0], cy + b[1], b[2], 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#39424a';
      ctx.font = 'bold 15px Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('FOG -' + (f.cost || 40), cx, cy);
      ctx.restore();
    });

    // hover ring (hover coords are plate-local, exactly where the pointer is)
    if (app.hover) {
      var hr = app.hover.side === 'R' ? lay.right : lay.left;
      var hx = hr.x + app.hover.x * lay.scale;
      var hy = hr.y + app.hover.y * lay.scale;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hx, hy, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(hx, hy, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
    }

    // find bursts: short-lived particle spray at the click point
    (app.bursts || []).forEach(function (b) {
      var age = (app.time - b.t0) / 480;
      if (age < 0 || age > 1) return;
      var rect = b.side === 'R' ? lay.right : lay.left;
      var cx = rect.x + b.x * lay.scale;
      var cy = rect.y + b.y * lay.scale;
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = b.color;
      for (var i = 0; i < 10; i++) {
        var a = (i / 10) * Math.PI * 2 + 0.35;
        var rr = 8 + age * 34;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3.2 - age * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // last-found flash ring
    if (app.flash && app.time < app.flash.until) {
      var fd = app.flash.diff;
      var t = 1 - (app.flash.until - app.time) / 450;
      ctx.strokeStyle = 'rgba(255,255,255,' + (1 - t).toFixed(2) + ')';
      ctx.lineWidth = 5;
      [lay.left, lay.right].forEach(function (r, i) {
        var cx = r.x + ((i === 1 ? fd.rx + st.plateShown : fd.lx)) * lay.scale;
        var cy = r.y + (i === 1 ? fd.ry : fd.ly) * lay.scale;
        ctx.beginPath(); ctx.arc(cx, cy, 24 + t * 26, 0, Math.PI * 2); ctx.stroke();
      });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
