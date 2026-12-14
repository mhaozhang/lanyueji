/* 高中数学 · 渲染与交互（纯前端） */
(function () {
  'use strict';
  var DATA = window.MATH_BRANCHES || [];
  var QUIZ = window.MATH_QUIZ || {};

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function renderQuiz(items) {
    var box = el('div', 'quiz fade');
    box.appendChild(el('div', 'lbl', '章节自测'));
    items.forEach(function (item, qi) {
      var card = el('div', 'qitem');
      var qp = el('p', 'q'); qp.textContent = (qi + 1) + '. ' + item.q;
      card.appendChild(qp);
      var opts = el('div', 'qopts');
      var solBtn = el('button', 'qsol-btn'); solBtn.type = 'button'; solBtn.textContent = '看解法 →';
      solBtn.style.display = 'none';
      var sol = el('div', 'qsol'); sol.textContent = item.sol;
      sol.style.display = 'none';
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

  function renderMap(mapGrid) {
    DATA.forEach(function (b) {
      var card = el('div', 'mcard fade');
      card.innerHTML =
        '<span class="tag">' + b.tag + '</span>' +
        '<h3>' + b.title + '</h3>' +
        '<p>' + b.summary + '</p>' +
        '<span class="go">查看 →</span>';
      card.addEventListener('click', function () {
        var t = document.getElementById('b-' + b.id);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      mapGrid.appendChild(card);
    });
  }

  function renderBranches(container) {
    DATA.forEach(function (b) {
      var sec = el('section', 'branch fade');
      sec.id = 'b-' + b.id;

      var head = el('div', 'branch-head');
      head.innerHTML = '<span class="tag">' + b.tag + '</span><h2>' + b.title + '</h2>';
      sec.appendChild(head);

      sec.appendChild(el('p', 'branch-sum', b.summary));

      var grid = el('div', 'kgrid');
      (b.cards || []).forEach(function (c) {
        var k = el('div', 'kcard');
        var inner = '<h4>' + c.t + '</h4><p>' + c.d + '</p>';
        if (c.f) inner += '<code class="f">' + c.f + '</code>';
        k.innerHTML = inner;
        grid.appendChild(k);
      });
      sec.appendChild(grid);

      if (b.formulas && b.formulas.length) {
        var fo = el('div', 'formulas');
        fo.innerHTML = '<div class="lbl">核心公式</div><div class="row">' +
          b.formulas.map(function (x) { return '<code>' + x + '</code>'; }).join('') + '</div>';
        sec.appendChild(fo);
      }

      if (b.diagram) {
        var di = el('div', 'diagram');
        di.innerHTML = b.diagram;
        sec.appendChild(di);
      }

      if (b.methods && b.methods.length) {
        var me = el('div', 'methods');
        b.methods.forEach(function (m) {
          me.appendChild(el('div', 'method', m));
        });
        sec.appendChild(me);
      }

      if (QUIZ[b.id] && QUIZ[b.id].length) {
        sec.appendChild(renderQuiz(QUIZ[b.id]));
      }

      container.appendChild(sec);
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
      if (href === path || (path === 'index.html' && href === './')) a.classList.add('on');
    });
  }

  function ready() {
    renderMap(document.getElementById('mapGrid'));
    renderBranches(document.getElementById('branches'));
    initFade();
    initNav();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
