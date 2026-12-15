// Seeded RNG (mulberry32). Every scene is generated from one seed, so a
// scene id fully reproduces its picture and its 8 differences - the tests
// rely on that for determinism checks.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  TT.makeRng = function (seed) {
    var s = (seed >>> 0) || 1;
    return {
      next: function () {
        s = (s + 0x6D2B79F5) >>> 0;
        var t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      int: function (n) { return Math.floor(this.next() * n); },
      range: function (a, b) { return a + this.next() * (b - a); },
      chance: function (pct) { return this.next() * 100 < pct; },
      pick: function (arr) { return arr[this.int(arr.length)]; }
    };
  };

  TT.hashSeed = function (text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  TT.shuffle = function (rng, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = rng.int(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
})(typeof window !== 'undefined' ? window : globalThis);
