// Scene catalogue: 6 harbor zones x 4 variants = 24 scenes. Object lists
// are placed by a seeded RNG (one stream per scene), so every scene is
// fully reproducible and the 8 differences per scene are derived from the
// same object list by diffgen.js. Scene space is 1000 x 768 units; the
// playfield plates render it at 0.56 scale.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  TT.SCENE_W = 1000;
  TT.SCENE_H = 768;

  // Per-type capabilities. rot/flip mutations need an asymmetric silhouette
  // (a flipped crate looks identical), so diffgen only assigns those
  // mutations to types flagged asym / spin.
  TT.TYPE_INFO = {
    boat:      { asym: true,  label: 'boat' },
    sailboat:  { asym: true,  label: 'sailboat' },
    crate:     { asym: false, label: 'crate' },
    barrel:    { asym: false, label: 'barrel' },
    buoy:      { asym: false, label: 'buoy' },
    gull:      { asym: true,  label: 'gull' },
    flag:      { asym: true,  label: 'flag' },
    netPile:   { asym: false, label: 'net pile' },
    stall:     { asym: false, label: 'stall' },
    basket:    { asym: false, label: 'basket' },
    umbrella:  { asym: true,  label: 'umbrella' },
    sign:      { asym: true,  label: 'signpost' },
    lantern:   { asym: false, label: 'lantern' },
    ropeCoil:  { asym: false, label: 'rope coil' },
    wheel:     { asym: false, spin: true, label: "ship's wheel" },
    bucket:    { asym: true,  label: 'bucket' },
    lighthouse:{ asym: false, label: 'lighthouse' },
    rock:      { asym: true,  label: 'rock' },
    starfish:  { asym: false, spin: true, label: 'starfish' },
    pierPost:  { asym: true,  label: 'pier post' },
    boatHull:  { asym: true,  label: 'hull on stands' },
    mast:      { asym: true,  label: 'mast' },
    cloud:     { asym: true,  label: 'cloud' },
    tree:      { asym: true,  label: 'tree' }
  };

  var ZONES = [
    {
      name: 'Harbor Dawn',
      sky: ['#ffd9a0', '#ff9e7d'], far: '#2e7f8f', ground: '#c98d5f', groundLine: '#a96f43',
      pool: ['boat', 'sailboat', 'crate', 'buoy', 'gull', 'flag', 'netPile', 'barrel', 'cloud', 'ropeCoil'],
      palette: ['#e84a3c', '#2e7f8f', '#f2b234', '#3f7cac', '#7fb069', '#e07a3f'],
      variants: ['First Light', 'Calm Water', 'Busy Quay', 'Golden Hour']
    },
    {
      name: 'Market Row',
      sky: ['#ffe8c2', '#ffb37d'], far: '#b85c48', ground: '#a9805a', groundLine: '#8a6544',
      pool: ['stall', 'crate', 'basket', 'umbrella', 'sign', 'lantern', 'barrel', 'flag', 'tree', 'gull'],
      palette: ['#d94f30', '#2e8f86', '#f2b234', '#8c5aa8', '#3f7cac', '#c94f6d'],
      variants: ['Morning Stall', 'Fruit Row', 'Cloth Corner', 'Festival Prep']
    },
    {
      name: 'Lantern Festival',
      sky: ['#3b2a63', '#7a3b69'], far: '#2a2148', ground: '#4a3566', groundLine: '#382a52',
      pool: ['lantern', 'boat', 'flag', 'buoy', 'wheel', 'gull', 'sign', 'basket', 'cloud'],
      palette: ['#ffcf3f', '#ff6b4a', '#ff4f8b', '#4ad2ff', '#7dff6a', '#ffa53f'],
      variants: ['Dusk Procession', 'River of Lights', 'Paper Moon', 'Grand Illumination']
    },
    {
      name: 'Boatyard',
      sky: ['#bfe3f2', '#7fc4de'], far: '#5b8a99', ground: '#9c8465', groundLine: '#7d6850',
      pool: ['boatHull', 'mast', 'crate', 'barrel', 'ropeCoil', 'wheel', 'netPile', 'bucket', 'sailboat'],
      palette: ['#c94f30', '#33658a', '#f2b234', '#6a994e', '#bc4749', '#2a9d8f'],
      variants: ['Keel Row', 'Sail Loft', 'Paint Shed', 'Launch Day']
    },
    {
      name: 'Lighthouse Point',
      sky: ['#a8d8ea', '#5b9bc4'], far: '#2f6f8f', ground: '#8d8578', groundLine: '#6f685c',
      pool: ['lighthouse', 'boat', 'buoy', 'gull', 'flag', 'rock', 'starfish', 'ropeCoil', 'cloud'],
      palette: ['#e84a3c', '#f5f0e6', '#2e7f8f', '#f2b234', '#46606e', '#ff8c42'],
      variants: ['North Beacon', 'Rocky Shore', 'Fog Signal', 'Storm Watch']
    },
    {
      name: 'Night Pier',
      sky: ['#16283f', '#2b4a6b'], far: '#1d3349', ground: '#3d4a57', groundLine: '#2c3844',
      pool: ['pierPost', 'lantern', 'boat', 'netPile', 'buoy', 'bucket', 'wheel', 'gull', 'crate'],
      palette: ['#ffb347', '#ff6b4a', '#4ad2ff', '#7fb069', '#e8e3d3', '#ff8fb3'],
      variants: ['Moon Tide', 'Quiet Berth', 'Night Catch', 'Last Ferry']
    }
  ];

  TT.ZONES = ZONES;
  TT.SCENE_COUNT = 24;
  TT.DIFFS_PER_SCENE = 8;

  TT.sceneSeed = function (sceneId) {
    return (TT.hashSeed('twin-tide-scene-' + sceneId) ^ 0x9e3779b9) >>> 0;
  };

  TT.sceneMeta = function (sceneId) {
    var idx = sceneId - 1;
    var zone = ZONES[Math.floor(idx / 4)];
    var v = idx % 4;
    return {
      id: sceneId,
      zoneIdx: Math.floor(idx / 4),
      variantIdx: v,
      zoneName: zone.name,
      variant: zone.variants[v],
      name: zone.name + ' ' + ['I', 'II', 'III', 'IV'][v] + ' - ' + zone.variants[v],
      seed: TT.sceneSeed(sceneId)
    };
  };

  // Per-variant composition (Round 3 polish): the four scenes of a zone
  // used to share one placement band, so they read as recolours of each
  // other. Each variant now owns a vertical band, a scale band, a density
  // and one large hero anchor (a big subject the eye lands on first, the
  // way the front-ranked entries stage theirs). All still seeded per scene.
  var VARIANT_BANDS = [
    { y0: 120, y1: 620, s0: 106, s1: 151, want: 36, hero: [230, 300] },
    { y0: 140, y1: 675, s0: 92, s1: 137, want: 38, hero: [500, 380] },
    { y0: 180, y1: 695, s0: 87, s1: 125, want: 40, hero: [770, 330] },
    { y0: 120, y1: 695, s0: 99, s1: 157, want: 36, hero: [500, 480] }
  ];

  // Place ~38 objects with rejection sampling so nothing overlaps badly.
  // Final polish: denser packing and larger subjects fill the plates the
  // way front-ranked thumbnails do (Round 3 plates read sparse in the
  // lower half). Deterministic for a given seed.
  TT.buildObjects = function (sceneId) {
    var meta = TT.sceneMeta(sceneId);
    var zone = ZONES[meta.zoneIdx];
    var band = VARIANT_BANDS[meta.variantIdx];
    var rng = TT.makeRng(meta.seed);
    var objs = [];
    var tries = 0;
    var want = band.want;
    function freshColors() {
      var color = rng.pick(zone.palette);
      var accent = rng.pick(zone.palette);
      if (accent === color) accent = rng.pick(zone.palette);
      return { color: color, accent: accent };
    }
    // Hero anchor first: one big zone-defining subject (the pool's first
    // type) at the variant's staging point, scaled up so the subject fills
    // the frame the way front-ranked thumbnails do.
    var heroCols = freshColors();
    objs.push({
      id: 'o0',
      type: zone.pool[0],
      x: band.hero[0], y: band.hero[1],
      s: 1.7,
      rot: 0,
      flip: false,
      color: heroCols.color,
      accent: heroCols.accent
    });
    while (objs.length < want && tries < 12000) {
      tries++;
      var type = rng.pick(zone.pool);
      var x = Math.round(rng.range(85, 915));
      var y = Math.round(rng.range(band.y0, band.y1));
      var ok = true;
      for (var i = 0; i < objs.length; i++) {
        var dx = objs[i].x - x, dy = objs[i].y - y;
        if (dx * dx + dy * dy < 92 * 92) { ok = false; break; }
      }
      if (!ok) continue;
      var cols = freshColors();
      objs.push({
        id: 'o' + objs.length,
        type: type,
        x: x, y: y,
        s: Math.round(rng.range(band.s0, band.s1)) / 100,
        rot: 0,
        flip: false,
        color: cols.color,
        accent: cols.accent
      });
    }
    return { meta: meta, zone: zone, objects: objs };
  };
})(typeof window !== 'undefined' ? window : globalThis);
