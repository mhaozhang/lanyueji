/* 行旅中国 · 公共工具（纯前端，零依赖） */
(function () {
  var W = window, D = document;
  var PALETTE = {
    north:      ['#a83c2c', '#d9865f'],
    northeast:  ['#3f6787', '#8fb1c6'],
    east:       ['#2f756c', '#83b4a6'],
    central:    ['#a8802f', '#d8bd7a'],
    south:      ['#2f807a', '#96cbc0'],
    southwest:  ['#7658a0', '#baa1d3'],
    northwest:  ['#b26a30', '#e0b277']
  };
  var KIND = {
    '古都': 'roof', '古城': 'wall', '近代': 'tower', '山水': 'peak',
    '边塞': 'dune', '海滨': 'wave', '园林': 'moon', '民族': 'tent',
    '非遗': 'roof', '美食': 'lantern'
  };
  var SHAPES = {
    peak: '<path d="M0 170 L62 96 L112 132 L186 48 L248 112 L312 70 L400 138 L400 170Z" fill="rgba(255,255,255,.16)"/>' +
          '<path d="M0 170 L96 128 L164 150 L244 106 L320 142 L400 118 L400 170Z" fill="rgba(0,0,0,.10)"/>',
    roof: '<path d="M40 170 L40 118 L200 76 L360 118 L360 170Z" fill="rgba(255,255,255,.14)"/>' +
          '<path d="M24 118 L200 62 L376 118 L352 118 L200 80 L48 118Z" fill="rgba(255,255,255,.26)"/>' +
          '<rect x="92" y="124" width="216" height="46" fill="rgba(0,0,0,.09)"/>',
    wall: '<path d="M0 170 L0 116 L400 116 L400 170Z" fill="rgba(255,255,255,.14)"/>' +
          '<path d="M0 116 L36 116 L36 100 L68 100 L68 116 L132 116 L132 100 L164 100 L164 116 L228 116 L228 100 L260 100 L260 116 L324 116 L324 100 L356 100 L356 116 L400 116 L400 126 L0 126Z" fill="rgba(255,255,255,.24)"/>' +
          '<rect x="176" y="130" width="48" height="40" rx="4" fill="rgba(0,0,0,.10)"/>',
    tower:'<rect x="72" y="80" width="42" height="90" fill="rgba(255,255,255,.17)"/>' +
          '<rect x="152" y="46" width="56" height="124" fill="rgba(255,255,255,.22)"/>' +
          '<rect x="246" y="92" width="38" height="78" fill="rgba(255,255,255,.15)"/>' +
          '<path d="M148 46 L180 24 L212 46Z" fill="rgba(255,255,255,.28)"/>',
    dune: '<path d="M0 170 Q90 92 190 132 T400 108 L400 170Z" fill="rgba(255,255,255,.16)"/>' +
          '<path d="M0 170 Q120 132 230 158 T400 142 L400 170Z" fill="rgba(0,0,0,.09)"/>' +
          '<rect x="292" y="96" width="30" height="42" fill="rgba(255,255,255,.22)"/>',
    wave: '<path d="M0 126 Q50 108 100 126 T200 126 T300 126 T400 126 L400 170 L0 170Z" fill="rgba(255,255,255,.17)"/>' +
          '<path d="M0 148 Q60 132 120 148 T240 148 T360 148 T400 144 L400 170 L0 170Z" fill="rgba(255,255,255,.12)"/>' +
          '<path d="M226 118 L226 52 L266 100Z" fill="rgba(255,255,255,.26)"/>',
    moon: '<circle cx="274" cy="92" r="62" fill="rgba(255,255,255,.13)"/>' +
          '<circle cx="274" cy="92" r="46" fill="rgba(0,0,0,.07)"/>' +
          '<path d="M0 170 L0 138 L120 138 L120 170Z" fill="rgba(255,255,255,.16)"/>' +
          '<path d="M96 138 L136 112 L176 138Z" fill="rgba(255,255,255,.24)"/>',
    tent: '<path d="M40 170 L120 90 L200 170Z" fill="rgba(255,255,255,.17)"/>' +
          '<path d="M180 170 L270 74 L360 170Z" fill="rgba(255,255,255,.22)"/>' +
          '<path d="M0 170 L400 170 L400 154 Q200 168 0 154Z" fill="rgba(0,0,0,.08)"/>',
    lantern: '<path d="M0 170 L0 104 L400 104 L400 170Z" fill="rgba(255,255,255,.13)"/>' +
             '<path d="M0 104 L200 66 L400 104 L372 104 L200 78 L28 104Z" fill="rgba(255,255,255,.26)"/>' +
             '<circle cx="120" cy="124" r="15" fill="rgba(255,255,255,.30)"/>' +
             '<circle cx="200" cy="130" r="15" fill="rgba(255,255,255,.30)"/>' +
             '<circle cx="280" cy="124" r="15" fill="rgba(255,255,255,.30)"/>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1]) : '';
  }
  function cover(c, small) {
    var p = PALETTE[c.region] || PALETTE.north;
    var k = SHAPES[KIND[c.themes[0]] || 'roof'] ? (KIND[c.themes[0]] || 'roof') : 'roof';
    var svg = '<svg viewBox="0 0 400 170" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 170 Q70 126 140 140 T280 132 T400 140 L400 170Z" fill="rgba(255,255,255,.07)"/>' +
      SHAPES[k] + '</svg>';
    return '<div class="cover' + (small ? ' small' : '') + '" style="--c1:' + p[0] + ';--c2:' + p[1] + '">' +
      '<span class="sun"></span>' + svg +
      '<span class="cover-tag">' + esc(c.prov) + '</span>' +
      '<span class="cover-name">' + esc(c.name) + '</span>' +
      '<span class="cover-alias">' + esc(c.alias) + '</span></div>';
  }
  function regionName(id) {
    var R = W.TV_REGIONS || [], i;
    for (i = 0; i < R.length; i++) if (R[i].id === id) return R[i].name;
    return id;
  }
  function themeName(id) {
    var T = W.TV_THEMES || [], i;
    for (i = 0; i < T.length; i++) if (T[i].id === id) return T[i].name;
    return id;
  }
  function byName(name) {
    var C = W.TV_CITIES || [], i;
    for (i = 0; i < C.length; i++) if (C[i].name === name) return C[i];
    return null;
  }
  function fade(root) {
    var ns = (root || D).querySelectorAll('.fade');
    if (!('IntersectionObserver' in W)) {
      for (var j = 0; j < ns.length; j++) ns[j].classList.add('in');
      return;
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '60px' });
    for (var i = 0; i < ns.length; i++) io.observe(ns[i]);
    // 兜底：观察器回调若因截图 / 后台标签 / 虚拟时间未触发，350ms 后一律显示
    setTimeout(function () {
      for (var k = 0; k < ns.length; k++) ns[k].classList.add('in');
    }, 350);
  }
  function initHead() {
    var path = location.pathname.split('/').pop() || 'index.html';
    var links = D.querySelectorAll('.site-nav a');
    for (var i = 0; i < links.length; i++) {
      var h = links[i].getAttribute('href').split('?')[0];
      if (h === path) links[i].classList.add('on');
    }
  }
  function ready(fn) {
    if (D.readyState !== 'loading') fn();
    else D.addEventListener('DOMContentLoaded', fn);
  }
  W.TV = {
    esc: esc, qs: qs, cover: cover, fade: fade, ready: ready,
    initHead: initHead, regionName: regionName, themeName: themeName,
    byName: byName, palette: PALETTE
  };
  ready(initHead);
})();
