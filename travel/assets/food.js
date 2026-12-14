/* 寻味中国：八大菜系 + 168 道风味索引 */
(function () {
  var W = window, D = document, T = W.TV;
  var C = W.TV_CITIES || [], R = W.TV_REGIONS || [], CU = W.TV_CUISINES || [];
  var ALL = [];
  C.forEach(function (c) {
    c.foods.forEach(function (f) {
      ALL.push({ n: f.n, d: f.d, k: f.k, city: c.name, prov: c.prov, region: c.region });
    });
  });
  var KINDS = [];
  ALL.forEach(function (x) { if (KINDS.indexOf(x.k) < 0) KINDS.push(x.k); });
  var st = { region: 'all', kind: 'all', kw: '' };

  function chips(host, list, key, label) {
    host.innerHTML = [{ v: 'all', t: label }].concat(list).map(function (d) {
      return '<button type="button" class="fchip' + (st[key] === d.v ? ' on' : '') +
        '" data-k="' + key + '" data-v="' + T.esc(d.v) + '">' + T.esc(d.t) + '</button>';
    }).join('');
  }
  function build() {
    chips(D.getElementById('fRegion'), R.map(function (r) { return { v: r.id, t: r.name }; }), 'region', '全部大区');
    chips(D.getElementById('fKind'), KINDS.map(function (k) { return { v: k, t: k }; }), 'kind', '全部类别');
    D.getElementById('cuisineStrip').innerHTML = CU.map(function (x) {
      return '<div class="cuisine fade" style="--cc:' + x.color + '"><b>' + T.esc(x.name) +
        '</b><span>' + T.esc(x.area) + '</span><p>' + T.esc(x.note) + '</p></div>';
    }).join('');
  }
  function initEvents() {
    D.getElementById('fBox').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.fchip') : null;
      if (!b) return;
      st[b.getAttribute('data-k')] = b.getAttribute('data-v'); build(); apply();
    });
    D.getElementById('fSearch').addEventListener('input', function (e) {
      st.kw = e.target.value.trim().toLowerCase(); apply();
    });
  }
  function apply() {
    var list = ALL.filter(function (x) {
      if (st.region !== 'all' && x.region !== st.region) return false;
      if (st.kind !== 'all' && x.k !== st.kind) return false;
      if (st.kw && (x.n + x.d + x.city + x.prov + x.k).toLowerCase().indexOf(st.kw) < 0) return false;
      return true;
    });
    D.getElementById('foodCount').textContent = '共 ' + list.length + ' / ' + ALL.length + ' 道风味';
    var g = D.getElementById('foodGrid');
    g.innerHTML = list.length ? list.map(function (x) {
      return '<article class="card food-card fade"><div class="fname">' + T.esc(x.n) + '</div>' +
        '<p class="fdesc">' + T.esc(x.d) + '</p>' +
        '<div class="from"><span class="chip ' + (x.k === '非遗' ? 'red' : 'plain') + '">' + T.esc(x.k) + '</span>' +
        '<span>' + T.esc(x.prov) + ' · </span>' +
        '<a href="cities.html?city=' + encodeURIComponent(x.city) + '">' + T.esc(x.city) + ' →</a></div></article>';
    }).join('') : '<div class="empty">没有匹配的风味，换个关键词试试。</div>';
    T.fade(g);
  }
  T.ready(function () {
    var r = T.qs('region'); if (r) st.region = r;
    var k = T.qs('kind'); if (k) st.kind = k;
    build(); initEvents(); apply(); T.fade();
  });
})();
