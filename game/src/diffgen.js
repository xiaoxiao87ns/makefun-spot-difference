// Difference generator: takes a scene's authored object list and derives
// the right-hand plate by applying exactly 8 typed mutations - color,
// missing, added, moved, rotated, scaled, flipped - at seeded, well-spaced
// anchor points. Every scene therefore has exactly 8 clickable differences
// (24 scenes x 8 = 192), each with a left-plate centre and a right-plate
// centre in scene coordinates.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  TT.MUTATION_KINDS = ['color', 'missing', 'added', 'moved', 'rotated', 'scaled', 'flipped'];
  TT.DIFF_RADIUS = 64;

  var PATTERN = ['color', 'color', 'missing', 'added', 'moved', 'rotated', 'scaled', 'flipped'];

  function clone(objs) { return JSON.parse(JSON.stringify(objs)); }

  function compatible(kind, type) {
    var info = TT.TYPE_INFO[type];
    if (kind === 'rotated') return !!(info && (info.asym || info.spin));
    if (kind === 'flipped') return !!(info && info.asym);
    return true;
  }

  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

  function farFromAll(x, y, pts, min) {
    for (var i = 0; i < pts.length; i++) {
      if (dist2(x, y, pts[i].x, pts[i].y) < min * min) return false;
    }
    return true;
  }

  TT.buildScene = function (sceneId) {
    var built = TT.buildObjects(sceneId);
    var meta = built.meta, zone = built.zone, left = built.objects;
    var rng = TT.makeRng(meta.seed ^ 0x51ab3);
    var right = clone(left);
    var byId = {};
    right.forEach(function (o) { byId[o.id] = o; });

    // Pick 8 well-spaced anchor objects, guaranteeing at least 3 anchors
    // whose silhouette supports rotated/flipped mutations (asym or spin),
    // so the mutation pattern always lands completely.
    var order = TT.shuffle(rng, left.slice());
    var asymOrder = TT.shuffle(rng, left.filter(function (o) {
      var inf = TT.TYPE_INFO[o.type];
      return inf && (inf.asym || inf.spin);
    }));
    function asymCapable(o) {
      var inf = TT.TYPE_INFO[o.type];
      return !!(inf && (inf.asym || inf.spin));
    }
    var anchors = [];
    var minSep = 165;
    while (minSep >= 100) {
      anchors = [];
      var ai2;
      for (ai2 = 0; ai2 < asymOrder.length && anchors.length < 3; ai2++) {
        if (farFromAll(asymOrder[ai2].x, asymOrder[ai2].y, anchors, minSep)) anchors.push(asymOrder[ai2]);
      }
      for (var i = 0; i < order.length && anchors.length < 8; i++) {
        var cand = order[i];
        var dup = false;
        for (var q = 0; q < anchors.length; q++) if (anchors[q].id === cand.id) dup = true;
        if (!dup && farFromAll(cand.x, cand.y, anchors, minSep)) anchors.push(cand);
      }
      var asymCount = anchors.filter(asymCapable).length;
      if (anchors.length === 8 && asymCount >= 3) break;
      if (minSep <= 100) break;
      minSep -= 15;
    }

    // Assign mutations scarce-first: flipped and rotated land on capable
    // anchors before anything else can claim them; the rest (all
    // any-type) fill the remaining anchors from a shuffled pool.
    var pool = TT.shuffle(rng, PATTERN.slice());
    function takeKind(kind) {
      var ix = pool.indexOf(kind);
      if (ix === -1) return false;
      pool.splice(ix, 1);
      return true;
    }
    var kinds = new Array(anchors.length).fill(null);
    var flipAt = -1, rotAt = -1;
    for (var fa = 0; fa < anchors.length; fa++) {
      var fi = TT.TYPE_INFO[anchors[fa].type];
      if (fi && fi.asym) { flipAt = fa; break; }
    }
    if (flipAt >= 0 && takeKind('flipped')) kinds[flipAt] = 'flipped';
    for (var ra = 0; ra < anchors.length; ra++) {
      if (ra === flipAt) continue;
      if (asymCapable(anchors[ra])) { rotAt = ra; break; }
    }
    if (rotAt >= 0 && takeKind('rotated')) kinds[rotAt] = 'rotated';
    for (var ga = 0; ga < anchors.length; ga++) {
      if (kinds[ga]) continue;
      var got = null;
      for (var m2 = 0; m2 < pool.length; m2++) {
        if (compatible(pool[m2], anchors[ga].type)) { got = pool.splice(m2, 1)[0]; break; }
      }
      kinds[ga] = got || 'color';
    }

    var diffs = [];
    var centers = anchors.map(function (a) { return { x: a.x, y: a.y }; });

    anchors.forEach(function (anchor, ai) {
      var kind = kinds[ai] || 'color';
      var info = TT.TYPE_INFO[anchor.type];
      var ro = byId[anchor.id];
      var d = {
        id: 'd' + diffs.length,
        kind: kind,
        type: anchor.type,
        lx: anchor.x, ly: anchor.y,
        rx: anchor.x, ry: anchor.y,
        r: TT.DIFF_RADIUS,
        label: ''
      };
      if (kind === 'color') {
        var alt = zone.palette.filter(function (c) { return c !== anchor.color; });
        ro.color = alt[rng.int(alt.length)];
        d.label = info.label + ' changed color';
      } else if (kind === 'missing') {
        right = right.filter(function (o) { return o.id !== anchor.id; });
        d.label = info.label + ' missing';
      } else if (kind === 'added') {
        var placed = null;
        for (var t = 0; t < 3000 && !placed; t++) {
          var ex = Math.round(rng.range(90, 910));
          var ey = Math.round(rng.range(120, 670));
          if (farFromAll(ex, ey, left, 110) && farFromAll(ex, ey, centers, 130)) {
            placed = { x: ex, y: ey };
          }
        }
        // Denser Final scenes can leave no strict spot: relax the
        // object-distance (still clear of neighbours) but never the
        // centre spacing, so diff centres stay >=100 apart.
        for (var t2 = 0; t2 < 3000 && !placed; t2++) {
          var ex2 = Math.round(rng.range(90, 910));
          var ey2 = Math.round(rng.range(120, 670));
          if (farFromAll(ex2, ey2, left, 72) && farFromAll(ex2, ey2, centers, 115)) {
            placed = { x: ex2, y: ey2 };
          }
        }
        if (!placed) {
          for (var ring = 0; ring < 24 && !placed; ring++) {
            var ra = ring * (Math.PI / 12);
            var rx2 = Math.round(Math.max(90, Math.min(910, anchor.x + Math.cos(ra) * 150)));
            var ry2 = Math.round(Math.max(120, Math.min(670, anchor.y + Math.sin(ra) * 150)));
            if (farFromAll(rx2, ry2, centers, 115)) placed = { x: rx2, y: ry2 };
          }
        }
        if (!placed) placed = { x: Math.max(90, Math.min(910, anchor.x + 130)), y: Math.max(120, Math.min(670, anchor.y - 70)) };
        var extra = {
          id: 'extra-' + d.id,
          type: rng.pick(zone.pool),
          x: placed.x, y: placed.y,
          s: Math.round(rng.range(85, 115)) / 100,
          rot: 0, flip: false,
          color: rng.pick(zone.palette),
          accent: rng.pick(zone.palette)
        };
        right.push(extra);
        d.type = extra.type;
        d.lx = placed.x; d.ly = placed.y;
        d.rx = placed.x; d.ry = placed.y;
        d.label = 'extra ' + TT.TYPE_INFO[extra.type].label;
      } else if (kind === 'moved') {
        var ang = rng.range(0, Math.PI * 2);
        var mag = rng.range(62, 92);
        var nx = Math.round(anchor.x + Math.cos(ang) * mag);
        var ny = Math.round(anchor.y + Math.sin(ang) * mag * 0.7);
        if (nx < 70 || nx > 930 || ny < 95 || ny > 695) {
          nx = Math.round(anchor.x - Math.cos(ang) * mag);
          ny = Math.round(anchor.y - Math.sin(ang) * mag * 0.7);
        }
        nx = Math.max(70, Math.min(930, nx));
        ny = Math.max(95, Math.min(695, ny));
        ro.x = nx; ro.y = ny;
        d.rx = nx; d.ry = ny;
        d.label = info.label + ' moved';
      } else if (kind === 'rotated') {
        ro.rot = (rng.chance(50) ? -1 : 1) * Math.round(rng.range(42, 78));
        d.label = info.label + ' turned';
      } else if (kind === 'scaled') {
        var f = rng.chance(50) ? 0.6 : 1.48;
        ro.s = Math.round(ro.s * f * 100) / 100;
        d.r = Math.round(TT.DIFF_RADIUS * Math.max(1, f));
        d.label = info.label + (f < 1 ? ' shrank' : ' grew bigger');
      } else if (kind === 'flipped') {
        ro.flip = !ro.flip;
        d.label = info.label + ' flipped';
      }
      diffs.push(d);
    });

    return {
      meta: meta, zone: zone,
      left: left, right: right, diffs: diffs,
      sceneId: sceneId
    };
  };

  // Hit test in scene coordinates. side 'L' tests left centres, 'R' tests
  // right centres (the caller un-shifts the right plate by the plate
  // offset first). Returns the diff or null.
  TT.diffAt = function (scene, side, x, y) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < scene.diffs.length; i++) {
      var d = scene.diffs[i];
      var cx = side === 'R' ? d.rx : d.lx;
      var cy = side === 'R' ? d.ry : d.ly;
      var dd = dist2(x, y, cx, cy);
      if (dd <= d.r * d.r && dd < bestD) { bestD = dd; best = d; }
    }
    return best;
  };
})(typeof window !== 'undefined' ? window : globalThis);
