/* 临床医学站 · 系统整合病例渲染（纯前端，数据来自 case-data.js / case-quiz.js） */
(function () {
  'use strict';
  var CASES = window.MED_CASES || [];
  var SYS = window.CASE_SYS || [];
  var QUIZ = window.CASE_QUIZ || [];
  var bySys = {};
  SYS.forEach(function (x) { bySys[x.id] = x; });

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function renderFilters(host) {
    if (!host) return;
    var defs = [['all', '全部 16 例']];
    SYS.forEach(function (s) { defs.push([s.id, s.name + ' 2']); });
    defs.forEach(function (d) {
      var b = el('button', 'case-filter' + (d[0] === 'all' ? ' on' : ''), d[1]);
      b.type = 'button';
      b.dataset.f = d[0];
      b.addEventListener('click', function () { apply(d[0]); });
      host.appendChild(b);
    });
  }

  function apply(f) {
    document.querySelectorAll('.case-card').forEach(function (c) {
      var show = (f === 'all') || (c.dataset.sys === f);
      c.style.display = show ? '' : 'none';
      if (show) c.classList.add('in');
    });
    document.querySelectorAll('.case-filter').forEach(function (b) {
      b.classList.toggle('on', b.dataset.f === f);
    });
  }

  function renderCases(host) {
    if (!host) return;
    CASES.forEach(function (c, i) {
      var s = bySys[c.sys] || { name: c.sys, color: '#6fa8dc' };
      var card = el('div', 'case-card fade');
      card.dataset.sys = c.sys;
      card.style.setProperty('--tc', s.color);

      var top = el('div', 'case-top');
      top.innerHTML =
        '<span class="case-no" style="color:' + s.color + ';background:' + s.color + '22">' +
          String(i + 1).padStart(2, '0') + '</span>' +
        '<div class="case-tt"><h3>' + c.title + '</h3>' +
          '<span class="case-sys">' + s.name + ' · ' + c.tag + '</span></div>' +
        '<span class="case-toggle">▸</span>';
      top.addEventListener('click', function () { card.classList.toggle('open'); });
      card.appendChild(top);

      var body = el('div', 'case-body');
      body.appendChild(el('p', 'branch-sum', c.brief));
      c.steps.forEach(function (st) {
        var v = st.v;
        if (st.k === '鉴别诊断') {
          v += '<div class="case-ddx">' +
            c.ddx.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>';
        }
        var row = el('div', 'case-step');
        row.innerHTML = '<div class="case-step-k">' + st.k + '</div>' +
                        '<div class="case-step-v">' + v + '</div>';
        body.appendChild(row);
      });
      var strip = el('div', 'wave-strip');
      strip.innerHTML = '关联工具 <b>' + c.tool + '</b> ｜ 对应课程 <b>' + c.cid + '</b> ｜ 六步推理链：机制 → 床边';
      body.appendChild(strip);
      card.appendChild(body);
      host.appendChild(card);
    });
  }

  function renderQuiz(host) {
    if (!host || !QUIZ.length) return;
    var box = el('div', 'quiz fade');
    box.appendChild(el('div', 'lbl', '病例自测 · 答后可看解法'));
    QUIZ.forEach(function (item, qi) {
      var card = el('div', 'qitem');
      card.appendChild(el('p', 'q', (qi + 1) + '. ' + item.q));
      var opts = el('div', 'qopts');
      var solBtn = el('button', 'qsol-btn', '看解法 →');
      solBtn.type = 'button';
      solBtn.style.display = 'none';
      var sol = el('div', 'qsol', item.sol);
      sol.style.display = 'none';
      item.opts.forEach(function (opt, oi) {
        var ob = el('button', 'qopt', opt);
        ob.type = 'button';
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
        sol.style.display = sol.style.display === 'none' ? '' : 'none';
      });
      box.appendChild(card);
    });
    host.appendChild(box);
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
      if (a.getAttribute('href') === path) a.classList.add('on');
    });
  }

  function ready() {
    renderFilters(document.getElementById('caseFilters'));
    renderCases(document.getElementById('caseGrid'));
    renderQuiz(document.getElementById('caseQuiz'));
    initFade();
    initNav();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
