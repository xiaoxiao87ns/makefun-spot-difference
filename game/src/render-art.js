// Illustrated scene art: one unified flat-vector style for the background
// and every object type. Objects are drawn in a local ~110-unit box centred
// on their anchor; the caller applies position, rotation, flip and scale.
// Every type uses obj.color as its main fill so a color mutation is always
// visible, and obj.accent as the secondary detail color.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  TT.shade = function (hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
    var gr = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
    var b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
    return 'rgb(' + r + ',' + gr + ',' + b + ')';
  };

  var OUT = 'rgba(24,18,12,0.88)';
  function poly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }
  function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }

  var DRAW = {
    boat: function (c, o) {
      poly(c, [[-52, 6], [52, 6], [40, 34], [-38, 34]]);
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = o.accent; c.fillRect(-52, 6, 104, 9);
      c.fillStyle = TT.shade(o.color, 0.78);
      poly(c, [[-16, -26], [18, -26], [24, 6], [-20, 6]]); c.fill(); c.stroke();
      c.fillStyle = '#dff4ff'; c.fillRect(-9, -19, 20, 12); c.strokeRect(-9, -19, 20, 12);
      c.fillStyle = o.accent; circ(c, -28, 20, 5); c.fill(); circ(c, -8, 20, 5); c.fill(); circ(c, 12, 20, 5); c.fill();
    },
    sailboat: function (c, o) {
      poly(c, [[-48, 22], [48, 22], [34, 42], [-32, 42]]);
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.strokeStyle = OUT; c.lineWidth = 5;
      c.beginPath(); c.moveTo(0, 24); c.lineTo(0, -52); c.stroke();
      poly(c, [[2, -50], [2, 12], [40, 12]]);
      c.fillStyle = o.accent; c.fill(); c.lineWidth = 3; c.stroke();
      poly(c, [[-2, -44], [-2, 12], [-30, 12]]);
      c.fillStyle = '#fdf6e3'; c.fill(); c.stroke();
      c.fillStyle = o.color; circ(c, 0, -54, 5); c.fill(); c.stroke();
    },
    crate: function (c, o) {
      c.fillStyle = o.color; c.fillRect(-38, -38, 76, 76);
      c.lineWidth = 4; c.strokeStyle = OUT; c.strokeRect(-38, -38, 76, 76);
      c.strokeStyle = TT.shade(o.color, 0.62); c.lineWidth = 7;
      c.beginPath(); c.moveTo(-38, -38); c.lineTo(38, 38); c.moveTo(38, -38); c.lineTo(-38, 38); c.stroke();
      c.strokeStyle = OUT; c.lineWidth = 3; c.strokeRect(-30, -30, 60, 60);
      c.fillStyle = o.accent;
      circ(c, -38, -38, 5); c.fill(); circ(c, 38, -38, 5); c.fill(); circ(c, -38, 38, 5); c.fill(); circ(c, 38, 38, 5); c.fill();
    },
    barrel: function (c, o) {
      c.beginPath();
      c.moveTo(-26, -42);
      c.bezierCurveTo(-38, -14, -38, 14, -26, 42);
      c.lineTo(26, 42);
      c.bezierCurveTo(38, 14, 38, -14, 26, -42);
      c.closePath();
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = TT.shade(o.color, 0.55);
      c.fillRect(-33, -18, 66, 8); c.fillRect(-33, 12, 66, 8);
      c.fillStyle = TT.shade(o.color, 1.25);
      c.beginPath(); c.ellipse(0, -42, 26, 8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    },
    buoy: function (c, o) {
      c.fillStyle = o.color; circ(c, 0, 8, 34); c.fill();
      c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = '#fdf6e3'; c.fillRect(-34, 0, 68, 13);
      c.strokeRect(-34, 0, 68, 13);
      poly(c, [[-13, -24], [13, -24], [7, -44], [-7, -44]]);
      c.fillStyle = o.accent; c.fill(); c.stroke();
      c.beginPath(); c.arc(0, -44, 8, 0, Math.PI * 2); c.strokeStyle = OUT; c.lineWidth = 4; c.stroke();
      c.fillStyle = OUT; circ(c, -14, 18, 4); c.fill(); circ(c, 14, 18, 4); c.fill();
    },
    gull: function (c, o) {
      c.fillStyle = TT.shade(o.color, 1.45); c.fill();
      c.beginPath(); c.ellipse(0, 6, 34, 18, -0.25, 0, Math.PI * 2);
      c.fillStyle = TT.shade(o.color, 1.3); c.fill();
      c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.beginPath(); c.ellipse(-4, 0, 20, 9, -0.5, 0, Math.PI * 2);
      c.fillStyle = o.color; c.fill(); c.stroke();
      circ(c, 26, -12, 12); c.fillStyle = '#fdf6e3'; c.fill(); c.stroke();
      poly(c, [[36, -12], [52, -8], [36, -4]]);
      c.fillStyle = o.accent; c.fill(); c.stroke();
      c.fillStyle = OUT; circ(c, 29, -14, 3); c.fill();
      c.lineWidth = 3; c.strokeStyle = TT.shade(o.color, 0.7);
      c.beginPath(); c.moveTo(-32, 12); c.lineTo(-48, 20); c.moveTo(-30, 16); c.lineTo(-44, 26); c.stroke();
      c.beginPath(); c.moveTo(-2, 22); c.lineTo(-4, 36); c.moveTo(8, 22); c.lineTo(8, 36); c.stroke();
    },
    flag: function (c, o) {
      c.strokeStyle = OUT; c.lineWidth = 6;
      c.beginPath(); c.moveTo(-16, 44); c.lineTo(-16, -48); c.stroke();
      poly(c, [[-16, -48], [44, -34], [-16, -18]]);
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.stroke();
      c.fillStyle = o.accent; circ(c, -16, -50, 7); c.fill(); c.stroke();
      c.fillStyle = TT.shade(o.color, 0.7); c.fillRect(-22, 40, 12, 8);
    },
    netPile: function (c, o) {
      c.fillStyle = o.color;
      circ(c, -22, 10, 26); c.fill(); circ(c, 16, 4, 30); c.fill(); circ(c, 0, 20, 30); c.fill();
      c.lineWidth = 3; c.strokeStyle = TT.shade(o.color, 0.6);
      for (var i = -1; i <= 1; i++) {
        c.beginPath(); c.arc(i * 18, 8, 24, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
        c.beginPath(); c.moveTo(i * 22 - 20, 30); c.lineTo(i * 22 + 14, -8); c.stroke();
      }
      c.fillStyle = o.accent; circ(c, 24, -8, 6); c.fill(); circ(c, -28, -2, 5); c.fill();
    },
    stall: function (c, o) {
      c.fillStyle = TT.shade(o.color, 0.7);
      c.fillRect(-44, -16, 8, 58); c.fillRect(36, -16, 8, 58);
      for (var i = 0; i < 5; i++) {
        c.fillStyle = i % 2 ? o.accent : o.color;
        poly(c, [[-52 + i * 21, -34], [-31 + i * 21, -34], [-36 + i * 21, -12], [-47 + i * 21, -12]]);
        c.fill();
      }
      c.lineWidth = 4; c.strokeStyle = OUT; c.strokeRect(-52, -34, 105, 22);
      c.fillStyle = TT.shade(o.color, 0.85); c.fillRect(-46, 14, 92, 28);
      c.strokeRect(-46, 14, 92, 28);
      c.fillStyle = o.accent;
      circ(c, -26, 8, 8); c.fill(); circ(c, -4, 8, 8); c.fill(); circ(c, 18, 8, 8); c.fill(); circ(c, 36, 8, 7); c.fill();
    },
    basket: function (c, o) {
      poly(c, [[-38, -8], [38, -8], [28, 40], [-28, 40]]);
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.strokeStyle = TT.shade(o.color, 0.62); c.lineWidth = 3;
      for (var y = 4; y <= 32; y += 10) { c.beginPath(); c.moveTo(-34, y); c.lineTo(34, y); c.stroke(); }
      c.strokeStyle = OUT; c.lineWidth = 5;
      c.beginPath(); c.ellipse(0, -8, 38, 9, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = o.accent;
      circ(c, -18, -16, 10); c.fill(); circ(c, 2, -20, 11); c.fill(); circ(c, 20, -15, 9); c.fill();
    },
    umbrella: function (c, o) {
      c.beginPath(); c.arc(0, 4, 46, Math.PI, 0);
      c.closePath();
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.strokeStyle = TT.shade(o.color, 0.65); c.lineWidth = 3;
      for (var i = -2; i <= 2; i++) {
        c.beginPath(); c.moveTo(0, -40); c.lineTo(i * 19, 4); c.stroke();
      }
      c.fillStyle = o.accent;
      for (var j = -2; j <= 2; j++) { circ(c, j * 19, 5, 5); c.fill(); }
      c.strokeStyle = OUT; c.lineWidth = 5;
      c.beginPath(); c.moveTo(0, -40); c.lineTo(0, 30); c.quadraticCurveTo(0, 44, 14, 40); c.stroke();
      c.fillStyle = o.accent; circ(c, 0, -44, 6); c.fill();
    },
    sign: function (c, o) {
      c.fillStyle = TT.shade(o.color, 0.7); c.fillRect(-5, -6, 10, 50);
      c.lineWidth = 4; c.strokeStyle = OUT; c.strokeRect(-5, -6, 10, 50);
      poly(c, [[-44, -44], [30, -44], [50, -26], [30, -8], [-44, -8]]);
      c.fillStyle = o.color; c.fill(); c.stroke();
      c.strokeStyle = TT.shade(o.color, 0.55); c.lineWidth = 4;
      c.beginPath(); c.moveTo(-34, -34); c.quadraticCurveTo(-12, -28, 10, -34); c.stroke();
      c.beginPath(); c.moveTo(-34, -20); c.quadraticCurveTo(-12, -14, 6, -20); c.stroke();
      c.fillStyle = o.accent; circ(c, 0, 8, 5); c.fill();
    },
    lantern: function (c, o) {
      c.strokeStyle = OUT; c.lineWidth = 4;
      c.beginPath(); c.moveTo(0, -46); c.lineTo(0, -34); c.stroke();
      c.fillStyle = TT.shade(o.color, 0.8); c.fillRect(-18, -34, 36, 9);
      c.strokeRect(-18, -34, 36, 9);
      c.beginPath();
      c.moveTo(-24, -25); c.quadraticCurveTo(-30, 4, -24, 30);
      c.lineTo(24, 30); c.quadraticCurveTo(30, 4, 24, -25); c.closePath();
      c.fillStyle = o.color; c.fill(); c.stroke();
      c.strokeStyle = TT.shade(o.color, 0.62); c.lineWidth = 3;
      for (var i = -1; i <= 1; i++) {
        c.beginPath(); c.moveTo(i * 13, -24); c.quadraticCurveTo(i * 16, 3, i * 13, 29); c.stroke();
      }
      c.fillStyle = '#fff3c4'; circ(c, 0, 3, 9); c.fill();
      c.fillStyle = TT.shade(o.color, 0.8); c.fillRect(-16, 30, 32, 8); c.strokeRect(-16, 30, 32, 8);
      c.strokeStyle = o.accent; c.lineWidth = 4;
      c.beginPath(); c.moveTo(0, 38); c.lineTo(0, 52); c.stroke();
      c.fillStyle = o.accent; circ(c, 0, 54, 5); c.fill();
    },
    ropeCoil: function (c, o) {
      c.strokeStyle = o.color; c.lineWidth = 9;
      c.beginPath(); c.ellipse(0, 6, 38, 24, 0, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 8;
      c.beginPath(); c.ellipse(0, 2, 27, 16, 0, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 7;
      c.beginPath(); c.ellipse(0, -2, 16, 10, 0, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = TT.shade(o.color, 0.65); c.lineWidth = 3;
      c.beginPath(); c.ellipse(0, 6, 38, 24, 0, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
      c.beginPath(); c.moveTo(36, 10); c.quadraticCurveTo(54, 22, 46, 36); c.stroke();
      c.fillStyle = o.accent; circ(c, -30, -14, 5); c.fill();
    },
    wheel: function (c, o) {
      c.strokeStyle = o.color; c.lineWidth = 10;
      circ(c, 0, 0, 34); c.stroke();
      c.lineWidth = 6;
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        c.beginPath();
        c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        c.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
        c.stroke();
        c.fillStyle = o.accent; circ(c, Math.cos(a) * 46, Math.sin(a) * 46, 5); c.fill();
      }
      c.fillStyle = o.accent; circ(c, 0, 0, 11); c.fill();
      c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    },
    bucket: function (c, o) {
      poly(c, [[-30, -14], [30, -14], [22, 38], [-22, 38]]);
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = o.accent; c.fillRect(-27, 2, 54, 9); c.strokeRect(-27, 2, 54, 9);
      c.strokeStyle = OUT; c.lineWidth = 4;
      c.beginPath(); c.arc(0, -14, 30, Math.PI, 0); c.stroke();
      c.fillStyle = '#bfe8ff'; c.beginPath(); c.ellipse(0, -14, 30, 8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    },
    lighthouse: function (c, o) {
      poly(c, [[-24, 48], [-15, -22], [15, -22], [24, 48]]);
      c.fillStyle = '#f5f0e6'; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.save();
      poly(c, [[-24, 48], [-15, -22], [15, -22], [24, 48]]); c.clip();
      c.fillStyle = o.color;
      c.fillRect(-26, 26, 52, 14); c.fillRect(-26, -2, 52, 14);
      c.restore();
      c.strokeStyle = OUT; c.lineWidth = 3;
      c.fillStyle = TT.shade(o.color, 0.75); c.fillRect(-20, -32, 40, 10); c.strokeRect(-20, -32, 40, 10);
      c.fillStyle = o.accent; c.fillRect(-12, -48, 24, 16); c.strokeRect(-12, -48, 24, 16);
      poly(c, [[-18, -48], [18, -48], [0, -64]]);
      c.fillStyle = OUT; c.fill();
      c.fillStyle = OUT; c.fillRect(-6, 30, 12, 18);
    },
    rock: function (c, o) {
      poly(c, [[-48, 30], [-30, -12], [-6, -34], [22, -26], [48, 6], [40, 32]]);
      c.fillStyle = TT.shade(o.color, 0.85); c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.strokeStyle = TT.shade(o.color, 0.55); c.lineWidth = 3;
      c.beginPath(); c.moveTo(-30, -12); c.lineTo(-4, 8); c.lineTo(22, -26); c.stroke();
      c.fillStyle = o.accent; circ(c, 14, 14, 5); c.fill(); circ(c, -22, 16, 4); c.fill();
    },
    starfish: function (c, o) {
      c.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        var r = i % 2 ? 17 : 38;
        var x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.closePath();
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = o.accent;
      circ(c, 0, 0, 5); c.fill();
      circ(c, 0, -22, 3.5); c.fill(); circ(c, 18, 12, 3.5); c.fill(); circ(c, -18, 12, 3.5); c.fill();
    },
    pierPost: function (c, o) {
      c.fillStyle = o.color; c.fillRect(-13, -44, 26, 92);
      c.lineWidth = 4; c.strokeStyle = OUT; c.strokeRect(-13, -44, 26, 92);
      c.fillStyle = TT.shade(o.color, 1.3); c.fillRect(-17, -50, 34, 10); c.strokeRect(-17, -50, 34, 10);
      c.strokeStyle = TT.shade(o.color, 0.6); c.lineWidth = 4;
      c.beginPath(); c.moveTo(-13, -18); c.lineTo(13, -10); c.moveTo(-13, 14); c.lineTo(13, 22); c.stroke();
      c.fillStyle = o.accent; circ(c, 6, 34, 5); c.fill(); circ(c, -7, 40, 4); c.fill();
    },
    boatHull: function (c, o) {
      poly(c, [[-54, -6], [54, -6], [40, 28], [-40, 28]]);
      c.fillStyle = o.color; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = o.accent; c.fillRect(-54, -6, 108, 8); c.strokeRect(-54, -6, 108, 8);
      c.strokeStyle = TT.shade(o.color, 0.65); c.lineWidth = 3;
      c.beginPath(); c.moveTo(-48, 10); c.lineTo(48, 10); c.stroke();
      c.fillStyle = TT.shade(o.color, 0.7);
      poly(c, [[-30, 28], [-16, 28], [-24, 48]]); c.fill(); c.stroke();
      poly(c, [[16, 28], [30, 28], [24, 48]]); c.fill(); c.stroke();
      c.fillStyle = o.accent; circ(c, -36, -16, 6); c.fill(); circ(c, 36, -16, 6); c.fill();
    },
    mast: function (c, o) {
      c.strokeStyle = OUT; c.lineWidth = 7;
      c.beginPath(); c.moveTo(0, 48); c.lineTo(0, -52); c.stroke();
      c.lineWidth = 5;
      c.beginPath(); c.moveTo(-30, -34); c.lineTo(30, -34); c.stroke();
      c.lineWidth = 3; c.strokeStyle = TT.shade(o.color, 0.8);
      c.beginPath(); c.moveTo(0, -50); c.lineTo(-38, 34); c.moveTo(0, -50); c.lineTo(38, 34); c.stroke();
      poly(c, [[0, -52], [26, -44], [0, -36]]);
      c.fillStyle = o.color; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = TT.shade(o.color, 0.75); c.fillRect(-9, 42, 18, 8);
      c.fillStyle = o.accent; circ(c, -30, -34, 5); c.fill(); circ(c, 30, -34, 5); c.fill();
    },
    cloud: function (c, o) {
      var base = TT.shade(o.color, 1.55);
      c.fillStyle = base;
      circ(c, -26, 6, 18); c.fill(); circ(c, 0, -8, 24); c.fill(); circ(c, 26, 6, 17); c.fill();
      c.fillRect(-42, 0, 84, 16);
      c.lineWidth = 3; c.strokeStyle = TT.shade(o.color, 0.8);
      c.beginPath(); c.arc(-26, 6, 18, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
      c.beginPath(); c.arc(0, -8, 24, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.fillStyle = o.accent; circ(c, 10, 2, 4); c.fill();
    },
    tree: function (c, o) {
      c.fillStyle = TT.shade(o.color, 0.55); c.fillRect(-6, 8, 12, 38);
      c.lineWidth = 3; c.strokeStyle = OUT; c.strokeRect(-6, 8, 12, 38);
      c.fillStyle = o.color;
      circ(c, -22, -12, 22); c.fill(); circ(c, 20, -14, 24); c.fill(); circ(c, 0, -30, 26); c.fill();
      c.lineWidth = 3; c.strokeStyle = TT.shade(o.color, 0.65);
      c.beginPath(); c.arc(0, -30, 26, Math.PI * 1.1, Math.PI * 1.8); c.stroke();
      c.fillStyle = o.accent;
      circ(c, -14, -20, 5); c.fill(); circ(c, 16, -28, 5); c.fill(); circ(c, 4, -8, 4); c.fill();
    }
  };

  TT.drawObject = function (ctx, o) {
    var fn = DRAW[o.type] || DRAW.crate;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate((o.rot || 0) * Math.PI / 180);
    var s = o.s * (o.flip ? -1 : 1);
    ctx.scale(s, o.s);
    // Ground shadow (Round 3 depth pass): a soft ellipse under every
    // subject grounds the flat vector art and makes the big hero read
    // as standing in the scene instead of floating on it.
    ctx.fillStyle = 'rgba(20,14,8,0.20)';
    ctx.beginPath();
    ctx.ellipse(4, 44, 46, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    fn(ctx, o);
    ctx.restore();
  };

  var STARS = [[120, 70, 3], [300, 120, 2], [520, 60, 3], [700, 150, 2], [880, 80, 3], [210, 180, 2], [640, 100, 2], [420, 170, 2], [60, 220, 2], [950, 200, 3]];

  // variantIdx (0..3) shifts the sun, the far skyline and the ground
  // texture per scene, so the four scenes of a zone stop sharing one
  // backdrop (Round 3 composition pass). Defaults to 0 for old callers.
  TT.drawBackground = function (ctx, zone, zoneIdx, variantIdx) {
    var vi = variantIdx || 0;
    var W = TT.SCENE_W, H = TT.SCENE_H;
    var grad = ctx.createLinearGradient(0, 0, 0, 470);
    grad.addColorStop(0, zone.sky[0]);
    grad.addColorStop(1, zone.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(-90, -10, W + 180, 480);
    // sun / moon (slides per variant)
    var night = (zoneIdx === 2 || zoneIdx === 5);
    var sunX = 828 - vi * 120, sunY = 104 + (vi % 2) * 26;
    ctx.fillStyle = night ? '#f2ecd8' : '#fff3c4';
    circ(ctx, sunX, sunY, night ? 34 : 44); ctx.fill();
    ctx.fillStyle = night ? 'rgba(242,236,216,0.18)' : 'rgba(255,243,196,0.25)';
    circ(ctx, sunX, sunY, night ? 52 : 66); ctx.fill();
    if (night) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      STARS.forEach(function (s) { circ(ctx, s[0] + vi * 17, s[1] + (vi % 2) * 9, s[2]); ctx.fill(); });
    }
    // distant band: sea or rooftops silhouette, heights seeded per variant
    ctx.fillStyle = zone.far;
    ctx.beginPath();
    ctx.moveTo(-90, 470);
    var bumps = [-90, 60, 180, 320, 470, 620, 780, 920, 1090];
    var baseHeights = [452, 428, 446, 420, 440, 432, 448, 426, 444];
    var hseed = 777 + zoneIdx * 131 + vi * 977;
    for (var i = 0; i < bumps.length; i++) {
      hseed = (hseed * 1103515245 + 12345) >>> 0;
      ctx.lineTo(bumps[i], baseHeights[i] + (hseed % 17) - 8);
    }
    ctx.lineTo(1090, 470); ctx.closePath(); ctx.fill();
    // lit windows on the far shore: tiny depth cues, seeded per variant
    ctx.fillStyle = 'rgba(255,214,120,0.75)';
    var wseed = 31337 + zoneIdx * 733 + vi * 389;
    for (var wn = 0; wn < 22; wn++) {
      wseed = (wseed * 1103515245 + 12345) >>> 0;
      var wdx = (wseed % 1040) - 20;
      wseed = (wseed * 1103515245 + 12345) >>> 0;
      var wdy = 424 + (wseed % 34);
      ctx.fillRect(wdx, wdy, 7, 9);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (var w = 0; w < 7; w++) {
      var wx = 40 + w * 150 + ((w * 73) % 60);
      ctx.fillRect(wx, 452 + (w % 3) * 6, 44, 4);
    }
    // ground
    ctx.fillStyle = zone.ground;
    ctx.fillRect(-90, 470, W + 180, H - 460);
    ctx.fillStyle = zone.groundLine;
    ctx.fillRect(-90, 468, W + 180, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    var seed = 12345 + zoneIdx * 999 + vi * 27183;
    for (var d = 0; d < 46; d++) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      var dx = (seed % 1120) - 60;
      seed = (seed * 1103515245 + 12345) >>> 0;
      var dy = 500 + (seed % 240);
      ctx.fillRect(dx, dy, 26, 4);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
