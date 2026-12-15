// Play HUD: top bar with the big REMAIN counter, the one-line scoring
// arithmetic (every number computed from state), the spend-lens / bank-lens
// choice buttons, and the footer strip whose counts match the title
// word-for-word.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  TT.arithLine = function (st) {
    var L = st.line;
    var s = 'SCORE ' + st.score + ' = ' + L.base + ' base';
    if (L.streakBonus > 0) s += ' + ' + L.streakBonus + ' streak';
    if (L.bankBonus > 0) s += ' + ' + L.bankBonus + ' BANK x3';
    if (L.wrongCount > 0) s += ' -' + (L.wrongCost || 0) + ' wrong';
    if (L.lensFinds > 0) s += ' (1 lens find at half)';
    s += '   |   finds x100 + streak - wrong x40 (x80 banked)';
    return s;
  };

  function button(ctx, r, label1, label2, fill, dim, textColor) {
    ctx.save();
    ctx.fillStyle = dim ? '#3a332a' : fill;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = dim ? '#6b5f4c' : '#1c1408'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = dim ? '#9c8f78' : (textColor || '#1c1408');
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText(label1, r.x + r.w / 2, r.y + r.h / 2 - 11);
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(label2, r.x + r.w / 2, r.y + r.h / 2 + 14);
    ctx.restore();
  }

  TT.drawHud = function (ctx, app) {
    var lay = TT.playLayout();
    var st = app.state;
    if (!st) return;

    // top bar
    ctx.fillStyle = '#241a10';
    ctx.fillRect(0, 0, 1280, 96);
    ctx.fillStyle = '#ffb02e';
    ctx.fillRect(0, 92, 1280, 4);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 26px Verdana, sans-serif';
    ctx.fillText('TWIN TIDE', 18, 26);
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillStyle = '#e8d9bd';
    ctx.fillText(st.meta.name, 18, 54);
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillStyle = '#9c8f78';
    ctx.fillText('Scene ' + st.sceneId + ' of 24', 18, 76);

    // REMAIN counter, big and centred above the plates (never over them)
    var remain = TT.remain(st);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d47';
    ctx.font = 'bold 54px Verdana, sans-serif';
    ctx.fillText('REMAIN ' + remain, 640, 40);
    // 8 pips: filled gold = found, hollow = still hidden
    for (var i = 0; i < 8; i++) {
      var px = 640 - 84 + i * 24;
      ctx.beginPath(); ctx.arc(px, 78, 8, 0, Math.PI * 2);
      if (i < st.foundOrder.length) {
        ctx.fillStyle = '#ffb02e'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#1c1408'; ctx.stroke();
      } else {
        ctx.lineWidth = 2; ctx.strokeStyle = '#ff5d47'; ctx.stroke();
      }
    }

    // score + streak, right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f5ead6';
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillText(String(st.score), 1262, 32);
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillStyle = '#e8d9bd';
    ctx.fillText('STREAK x' + st.streak + '   BEST x' + st.bestStreak, 1262, 62);
    ctx.font = '12px Verdana, sans-serif';
    var elapsedSec = Math.floor((app.sceneElapsed || 0) / 1000);
    var clockText = Math.floor(elapsedSec / 60) + ':' + ('0' + (elapsedSec % 60)).slice(-2);
    // Par clock (Final polish): every scene carries a 1:30 par. Beating
    // par is the speedrun target; running past it turns the clock red.
    // No hard limit and no score change - par is a visible target, the
    // elapsed clock stays honest (holds in pause).
    ctx.fillStyle = elapsedSec > 90 ? '#ff5d47' : '#9c8f78';
    ctx.fillText('WRONG x' + st.wrong + (st.banked ? ' (-80 banked each)' : ' (-40 each)') + '   TIME ' + clockText + ' / PAR 1:30', 1262, 82);

    // wrong flash vignette edge
    if (app.wrongFlashUntil && app.time < app.wrongFlashUntil) {
      ctx.strokeStyle = 'rgba(255,60,40,0.85)';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 1270, 710);
    }

    // arithmetic line
    ctx.fillStyle = '#1e150c';
    ctx.fillRect(lay.arith.x, lay.arith.y, lay.arith.w, lay.arith.h);
    ctx.strokeStyle = '#6b5f4c'; ctx.lineWidth = 2;
    ctx.strokeRect(lay.arith.x, lay.arith.y, lay.arith.w, lay.arith.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5ead6';
    ctx.font = 'bold 23px Verdana, sans-serif';
    ctx.fillText(TT.arithLine(st), 640, lay.arith.y + lay.arith.h / 2 + 1);

    // the one-lens choice: real buttons with real states
    var lensDim = st.lensSpent || st.banked || st.cleared;
    var lensLabel1 = st.lensSpent ? 'LENS SPENT' : (st.banked ? 'LENS LOCKED BY BANK' : 'SPEND LENS [L]');
    var lensLabel2 = st.lensSpent ? 'revealed 1 flaw at +50' : (st.banked ? 'banked away unused' : 'reveal 1 flaw at HALF score (+50)');
    button(ctx, lay.lensBtn, lensLabel1, lensLabel2, '#35d3e8', lensDim);

    var bankDim = st.lensSpent || st.cleared;
    var bankLabel1 = st.banked ? 'LENS BANKED' : 'BANK LENS [B]';
    var bankLabel2 = st.banked ? 'last flaw unaided pays TRIPLE (+200)' : 'seal it: last pays x3, wrong x80, plate slides more';
    button(ctx, lay.bankBtn, bankLabel1, bankLabel2, '#ffb02e', bankDim && !st.banked);

    button(ctx, lay.pauseBtn, 'PAUSE [Esc]', 'P pause - M mute - F full', '#6b5f4c', false, '#f5ead6');

    // plate readout, short enough to clear the lens button
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillStyle = '#ffb02e';
    ctx.fillText('PLATE ' + (st.plate >= 0 ? '+' : '') + st.plate + (st.banked ? ' - BANKED: slides harder, wrong x80' : ' - slides every find'), 18, lay.choices.y + 40);

    // footer strip: counts identical to the title, word for word
    ctx.fillStyle = '#241a10';
    ctx.fillRect(lay.footer.x, lay.footer.y, lay.footer.w, lay.footer.h);
    ctx.fillStyle = '#ffb02e';
    ctx.fillRect(0, lay.footer.y, 1280, 3);
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.fillStyle = '#f5ead6';
    ctx.fillText(TT.COUNTS_LINE, 18, lay.footer.y + 25);
    ctx.textAlign = 'right';
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillStyle = '#9c8f78';
    ctx.fillText('Click a plate to mark a flaw - L lens - B bank - Tab next scene - M mute - F fullscreen', 1262, lay.footer.y + 25);
    ctx.textAlign = 'left';
  };
})(typeof window !== 'undefined' ? window : globalThis);
