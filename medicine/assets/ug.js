/* 临床医学站 · 临床课程板块渲染（纯前端，数据来自 ug-data.js / ug-quiz.js） */
(function () {
  'use strict';
  var COURSES = window.UG_COURSES || [];
  var TRACKS = window.UG_TRACKS || [];
  var YEARS = window.UG_YEARS || [];
  var BRIDGE = window.UG_BRIDGE || [];
  var QUIZ = window.UG_QUIZ || {};
  var byId = {}, trackById = {};
  COURSES.forEach(function (c) { byId[c.id] = c; });
  TRACKS.forEach(function (t) { trackById[t.id] = t; });

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function jump(id) {
    var t = document.getElementById(id);
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* 六条主线 */
  function renderTracks(host) {
    if (!host) return;
    TRACKS.forEach(function (t, i) {
      var n = COURSES.filter(function (c) { return c.track === t.id; }).length;
      var card = el('div', 'track-card fade');
      card.style.setProperty('--tc', t.color);
      card.innerHTML =
        '<div class="tc-top"><span class="tc-no">0' + (i + 1) + '</span><span class="tc-en">' + t.en + '</span></div>' +
        '<h3>' + t.name + '</h3>' +
        '<p>' + t.desc + '</p>' +
        '<span class="tc-count">' + n + ' 门课</span>';
      card.addEventListener('click', function () { applyFilter(t.id); jump('ug-courses'); });
      host.appendChild(card);
    });
  }

  /* 先修路线：按五个阶段分组，chip 可跳到课程详情 */
  function renderPath(host) {
    if (!host) return;
    YEARS.forEach(function (y) {
      var row = el('div', 'year-row fade');
      row.id = y.id;
      var head = el('div', 'year-head');
      head.innerHTML = '<span class="year-label">' + y.label + '</span>' +
        '<span class="year-sub">' + y.sub + '</span>';
      row.appendChild(head);
      var chips = el('div', 'year-chips');
      y.ids.forEach(function (id) {
        var c = byId[id];
        if (!c) return;
        var b = el('button', 'ychip');
        b.type = 'button';
        b.style.setProperty('--tc', trackById[c.track] ? trackById[c.track].color : '#6fa8dc');
        b.textContent = c.title;
        b.title = '跳到该课程详解';
        b.addEventListener('click', function () { jump('ug-' + id); });
        chips.appendChild(b);
      });
      row.appendChild(chips);
      row.appendChild(el('p', 'year-note', y.note));
      host.appendChild(row);
    });
  }

  /* 章节自测 */
  function renderQuiz(items) {
    var box = el('div', 'quiz');
    box.appendChild(el('div', 'lbl', '章节自测 · 答后可看解法'));
    items.forEach(function (item, qi) {
      var card = el('div', 'qitem');
      card.appendChild(el('p', 'q', (qi + 1) + '. ' + item.q));
      var opts = el('div', 'qopts');
      var solBtn = el('button', 'qsol-btn'); solBtn.type = 'button'; solBtn.textContent = '看解法 →';
      solBtn.style.display = 'none';
      var sol = el('div', 'qsol'); sol.textContent = item.sol; sol.style.display = 'none';
      item.opts.forEach(function (opt, oi) {
        var ob = el('button', 'qopt'); ob.type = 'button'; ob.textContent = opt;
        ob.addEventListener('click', function () {
          if (card.classList.contains('answered')) return;
          card.classList.add('answered');
          ob.classList.add(oi === item.ans ? 'right' : 'wrong');
          if (opts.children[item.ans]) opts.children[item.ans].classList.add('right');
          solBtn.style.display = '';
        });
        opts.appendChild(ob);
      });
      card.appendChild(opts);
      card.appendChild(solBtn);
      card.appendChild(sol);
      solBtn.addEventListener('click', function () {
        sol.style.display = (sol.style.display === 'none') ? '' : 'none';
      });
      box.appendChild(card);
    });
    return box;
  }

  /* 24 门课详解 */
  function renderCourses(host) {
    if (!host) return;
    COURSES.forEach(function (c) {
      var t = trackById[c.track] || { name: '其他', color: '#6fa8dc' };
      var sec = el('section', 'branch ug-course fade');
      sec.id = 'ug-' + c.id;
      sec.dataset.track = c.track;
      sec.dataset.year = String(c.year);
      sec.style.setProperty('--tc', t.color);

      var head = el('div', 'branch-head');
      head.innerHTML = '<span class="tag" style="color:' + t.color + ';border-color:' + t.color + '66">' + t.name + ' · 阶段 ' + c.year + '</span>' +
        '<h2>' + c.title + '</h2><span class="ug-en">' + c.en + '</span>';
      sec.appendChild(head);

      var meta = el('div', 'ug-meta');
      meta.innerHTML = '<span><i>先修</i> ' + (c.pre.length
        ? c.pre.map(function (p) { return '<a href="#ug-' + p + '" class="pre-link">' + (byId[p] ? byId[p].title : p) + '</a>'; }).join(' · ')
        : c.preText) + '</span>';
      sec.appendChild(meta);

      sec.appendChild(el('p', 'branch-sum', c.summary));

      var grid = el('div', 'kgrid');
      (c.cards || []).forEach(function (k) {
        var inner = '<h4>' + k.t + '</h4><p>' + k.d + '</p>';
        if (k.f) inner += '<code class="f">' + k.f + '</code>';
        grid.appendChild(el('div', 'kcard', inner));
      });
      sec.appendChild(grid);

      if (c.formulas && c.formulas.length) {
        var fo = el('div', 'formulas');
        fo.innerHTML = '<div class="lbl">核心公式 / 方程</div><div class="row">' +
          c.formulas.map(function (x) { return '<code>' + x + '</code>'; }).join('') + '</div>';
        sec.appendChild(fo);
      }
      if (c.methods && c.methods.length) {
        var me = el('div', 'methods');
        c.methods.forEach(function (m) { me.appendChild(el('div', 'method', m)); });
        sec.appendChild(me);
      }
      if (c.bridge) sec.appendChild(el('p', 'ug-bridge-line', '<b>↳ 与基础医学的接口：</b>' + c.bridge));
      if (QUIZ[c.id] && QUIZ[c.id].length) sec.appendChild(renderQuiz(QUIZ[c.id]));

      host.appendChild(sec);
    });
  }

  /* 筛选：全部 / 六条主线 / 五个阶段 */
  function applyFilter(f) {
    document.querySelectorAll('.ug-course').forEach(function (sec) {
      var show = (f === 'all') || (sec.dataset.track === f) ||
        (f.indexOf('year') === 0 && sec.dataset.year === f.slice(4));
      sec.style.display = show ? '' : 'none';
      if (show) sec.classList.add('in');
    });
    document.querySelectorAll('.ug-filter').forEach(function (b) {
      b.classList.toggle('on', b.dataset.f === f);
    });
  }
  function renderFilters(host) {
    if (!host) return;
    var defs = [
      ['all', '全部 24 门'],
      ['diag', '诊断与技能'], ['internal', '内科系统'], ['surg', '外科与操作'],
      ['special', '专科与人群'], ['critical', '急症与重症'], ['method', '方法·循证·人文'],
      ['year1', '阶段一 桥梁'], ['year2', '阶段二 内科'], ['year3', '阶段三 外科急症'],
      ['year4', '阶段四 专科'], ['year5', '阶段五 实习']
    ];
    defs.forEach(function (d) {
      var b = el('button', 'ug-filter' + (d[0] === 'all' ? ' on' : ''), d[1]);
      b.type = 'button'; b.dataset.f = d[0];
      b.addEventListener('click', function () { applyFilter(d[0]); });
      host.appendChild(b);
    });
  }

  /* 基础机制 → 床边决策衔接对照 */
  function renderBridge(host) {
    if (!host) return;
    BRIDGE.forEach(function (b, i) {
      var row = el('div', 'bridge-row fade');
      row.innerHTML =
        '<div class="bg-i">' + String(i + 1).padStart(2, '0') + '</div>' +
        '<div class="bg-hs">' + b.hs + '</div>' +
        '<div class="bg-arrow">→</div>' +
        '<div class="bg-ug">' + b.ug + '</div>' +
        '<p class="bg-note">' + b.note + '</p>';
      var c = byId[b.cid];
      var link = el('button', 'bg-go', c ? '看「' + c.title + '」 ↗' : '查看课程 ↗');
      link.type = 'button';
      link.addEventListener('click', function () { jump('ug-' + b.cid); });
      row.appendChild(link);
      host.appendChild(row);
    });
  }

  function initFade() {
    var els = document.querySelectorAll('.fade');
    if (!els.length) return;
    document.documentElement.classList.add('js-anim');
    var revealAll = function () { els.forEach(function (e) { e.classList.add('in'); }); };
    if (!('IntersectionObserver' in window)) { revealAll(); return; }
    setTimeout(revealAll, 1800);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
    els.forEach(function (e) { io.observe(e); });
  }
  function initNav() {
    var path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.topnav a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href === path) a.classList.add('on');
    });
    // 先修链接用平滑滚动代替默认锚跳
    document.querySelectorAll('.pre-link').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href').slice(1);
        var t = document.getElementById(id);
        if (t) { e.preventDefault(); jump(id); }
      });
    });
  }

  function ready() {
    renderTracks(document.getElementById('ugTracks'));
    renderPath(document.getElementById('ugPath'));
    renderFilters(document.getElementById('ugFilters'));
    renderCourses(document.getElementById('ugCourses'));
    renderBridge(document.getElementById('ugBridge'));
    initFade();
    initNav();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
