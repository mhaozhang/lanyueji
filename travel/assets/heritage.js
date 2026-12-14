/* 古迹长廊：朝代分布 + 世界遗产标记 + 多维筛选 */
(function () {
  var W = window, D = document, T = W.TV;
  var C = W.TV_CITIES || [], R = W.TV_REGIONS || [];
  var ERAS = ['史前', '先秦', '秦汉', '魏晋南北朝', '隋唐五代', '宋元', '明清', '近代', '自然与其他'];
  var ALL = [];
  C.forEach(function (c) {
    c.heritage.forEach(function (h) {
      ALL.push({ n: h.n, era: h.era, d: h.d, wh: h.wh, k: h.k, city: c.name, prov: c.prov, region: c.region });
    });
  });
  function bucket(s) {
    if (/自然|地貌|冰川|喀斯特/.test(s)) return '自然与其他';
    if (/旧石器|新石器|商|周|青铜|史前/.test(s)) return '史前';
    if (/先秦|春秋|战国/.test(s)) return '先秦';
    if (/秦|汉|西汉|东汉|三国/.test(s)) return '秦汉';
    if (/魏|晋|南北朝|十六国|辽/.test(s)) return '魏晋南北朝';
    if (/隋|唐|五代|渤海/.test(s)) return '隋唐五代';
    if (/宋|元|金|西夏/.test(s)) return '宋元';
    if (/明|清/.test(s)) return '明清';
    if (/近代|现代|当代|民国/.test(s)) return '近代';
    return '自然与其他';
  }
  ALL.forEach(function (x) { x.bucket = bucket(x.era); });
  var KINDS = [];
  ALL.forEach(function (x) { if (KINDS.indexOf(x.k) < 0) KINDS.push(x.k); });
  var st = { era: 'all', kind: 'all', region: 'all', wh: false, kw: '' };

  function chips(host, list, key, label) {
    host.innerHTML = [{ v: 'all', t: label }].concat(list).map(function (d) {
      return '<button type="button" class="fchip' + (st[key] === d.v ? ' on' : '') +
        '" data-k="' + key + '" data-v="' + T.esc(d.v) + '">' + T.esc(d.t) + '</button>';
    }).join('');
  }
  function build() {
    chips(D.getElementById('fEra'), ERAS.map(function (e) { return { v: e, t: e }; }), 'era', '全部时期');
    chips(D.getElementById('fKind'), KINDS.map(function (k) { return { v: k, t: k }; }), 'kind', '全部类型');
    chips(D.getElementById('fRegion'), R.map(function (r) { return { v: r.id, t: r.name }; }), 'region', '全部大区');
    D.getElementById('eraStrip').innerHTML = ERAS.map(function (e) {
      var n = ALL.filter(function (x) { return x.bucket === e; }).length;
      return '<span class="era-pill">' + e + '<b>' + n + '</b></span>';
    }).join('');
  }
  function initEvents() {
    D.getElementById('fBox').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.fchip') : null;
      if (!b) return;
      st[b.getAttribute('data-k')] = b.getAttribute('data-v'); build(); apply();
    });
    var chk = D.getElementById('fWh');
    chk.addEventListener('change', function () { st.wh = chk.checked; apply(); });
    D.getElementById('fSearch').addEventListener('input', function (e) {
      st.kw = e.target.value.trim().toLowerCase(); apply();
    });
  }
  function apply() {
    var list = ALL.filter(function (x) {
      if (st.era !== 'all' && x.bucket !== st.era) return false;
      if (st.kind !== 'all' && x.k !== st.kind) return false;
      if (st.region !== 'all' && x.region !== st.region) return false;
      if (st.wh && !x.wh) return false;
      if (st.kw && (x.n + x.d + x.city + x.era + x.k).toLowerCase().indexOf(st.kw) < 0) return false;
      return true;
    });
    D.getElementById('herCount').textContent = '共 ' + list.length + ' / ' + ALL.length + ' 处古迹';
    var g = D.getElementById('herGrid');
    g.innerHTML = list.length ? list.map(function (x) {
      return '<article class="card her-card fade"><div class="fname">' + T.esc(x.n) +
        (x.wh ? '<span class="wh">◆ 世界遗产</span>' : '') + '</div>' +
        '<p class="fdesc">' + T.esc(x.d) + '</p>' +
        '<div class="from"><span class="chip gold">' + T.esc(x.era) + '</span>' +
        '<span class="chip plain">' + T.esc(x.k) + '</span><span>' + T.esc(x.prov) + ' · </span>' +
        '<a href="cities.html?city=' + encodeURIComponent(x.city) + '">' + T.esc(x.city) + ' →</a></div></article>';
    }).join('') : '<div class="empty">没有匹配的古迹，换个条件试试。</div>';
    T.fade(g);
  }
  T.ready(function () {
    var e = T.qs('era'); if (e) st.era = e;
    build(); initEvents(); apply(); T.fade();
  });
})();
