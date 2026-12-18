/* VVKA shared helpers: number formatting and lightweight SVG charts (no external libraries). */
(function () {
  'use strict';

  var usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function money(n, decimals) {
    if (!isFinite(n)) return '—';
    if (Math.abs(n) >= 1e15) return '—';
    return decimals === 2 ? usd2.format(n) : usd0.format(n);
  }

  function compact(n) {
    if (!isFinite(n)) return '—';
    var abs = Math.abs(n);
    if (abs >= 1e12) return '$' + (n / 1e12).toFixed(1) + 'T';
    if (abs >= 1e9) return '$' + (n / 1e9).toFixed(1) + 'B';
    if (abs >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (abs >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toFixed(0);
  }

  function pct(n, digits) {
    if (!isFinite(n)) return '—';
    return (n * 100).toFixed(digits == null ? 2 : digits) + '%';
  }

  function num(id) {
    var el = document.getElementById(id);
    if (!el) return NaN;
    return parseFloat(el.value);
  }

  /* Line / area chart. data: [{ label, value, value2? }] */
  function lineChart(target, data, opts) {
    opts = opts || {};
    var W = 560, H = 280, padL = 58, padR = 16, padT = 18, padB = 38;
    var iw = W - padL - padR, ih = H - padT - padB;
    var max = 0;
    data.forEach(function (d) {
      max = Math.max(max, d.value, d.value2 || 0);
    });
    if (!isFinite(max) || max <= 0) max = 1;
    max = niceMax(max);

    function x(i) { return padL + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw); }
    function y(v) { return padT + ih - (v / max) * ih; }

    var parts = [];
    parts.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (opts.ariaLabel || 'Chart') + '">');
    parts.push('<defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + (opts.color || '#0e8f6a') + '" stop-opacity=".28"/><stop offset="100%" stop-color="' + (opts.color || '#0e8f6a') + '" stop-opacity="0"/></linearGradient></defs>');

    // horizontal grid + y labels
    var ticks = 4;
    for (var t = 0; t <= ticks; t++) {
      var v = (max / ticks) * t;
      var yy = y(v);
      parts.push('<line x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '" stroke="#e3ebf3" stroke-width="1"/>');
      parts.push('<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#5b6b7c">' + compact(v) + '</text>');
    }

    // area + line
    var linePts = data.map(function (d, i) { return x(i).toFixed(1) + ',' + y(d.value).toFixed(1); });
    if (data.length > 1) {
      parts.push('<polygon points="' + x(0).toFixed(1) + ',' + y(0).toFixed(1) + ' ' + linePts.join(' ') + ' ' + x(data.length - 1).toFixed(1) + ',' + y(0).toFixed(1) + '" fill="url(#gArea)"/>');
      parts.push('<polyline points="' + linePts.join(' ') + '" fill="none" stroke="' + (opts.color || '#0e8f6a') + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>');
    }
    data.forEach(function (d, i) {
      parts.push('<circle cx="' + x(i).toFixed(1) + '" cy="' + y(d.value).toFixed(1) + '" r="3" fill="#fff" stroke="' + (opts.color || '#0e8f6a') + '" stroke-width="2"/>');
    });

    // optional second series (dashed)
    if (opts.series2) {
      var pts2 = data.map(function (d, i) { return x(i).toFixed(1) + ',' + y(d.value2 || 0).toFixed(1); });
      if (data.length > 1) parts.push('<polyline points="' + pts2.join(' ') + '" fill="none" stroke="#b7791f" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>');
    }

    // x labels (up to 6)
    var step = Math.max(1, Math.ceil(data.length / 6));
    data.forEach(function (d, i) {
      if (i % step === 0 || i === data.length - 1) {
        parts.push('<text x="' + x(i).toFixed(1) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11" fill="#5b6b7c">' + d.label + '</text>');
      }
    });
    parts.push('</svg>');
    target.innerHTML = parts.join('');
  }

  /* Simple bar chart. data: [{ label, value }] */
  function barChart(target, data, opts) {
    opts = opts || {};
    var W = 560, H = 240, padL = 16, padR = 16, padT = 18, padB = 42;
    var iw = W - padL - padR, ih = H - padT - padB;
    var max = 0;
    data.forEach(function (d) { max = Math.max(max, d.value); });
    if (!isFinite(max) || max <= 0) max = 1;
    max = niceMax(max);
    var n = data.length;
    var gap = 14;
    var bw = Math.min(90, (iw - gap * (n + 1)) / Math.max(n, 1));
    var parts = ['<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (opts.ariaLabel || 'Chart') + '">'];
    data.forEach(function (d, i) {
      var h = (d.value / max) * ih;
      var bx = padL + gap + i * (bw + gap);
      var by = padT + ih - h;
      parts.push('<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(h, 1).toFixed(1) + '" rx="6" fill="' + (d.color || opts.color || '#0e8f6a') + '"/>');
      parts.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (by - 6).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#0d2b45">' + compact(d.value) + '</text>');
      parts.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (H - 16) + '" text-anchor="middle" font-size="11" fill="#5b6b7c">' + d.label + '</text>');
    });
    parts.push('</svg>');
    target.innerHTML = parts.join('');
  }

  function niceMax(v) {
    var exp = Math.floor(Math.log(v) / Math.LN10);
    var base = Math.pow(10, exp);
    var f = v / base;
    var nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return nf * base;
  }

  window.VVKA = { money: money, compact: compact, pct: pct, num: num, lineChart: lineChart, barChart: barChart };
})();
