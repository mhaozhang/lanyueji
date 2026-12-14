/* 通用 2D 绘图画布工具（数学/物理/化学/生物/临床医学共用）
   - compile(expr): 把含 x 与参数 a,b,c 的表达式编译成函数，失败返回 {error}
   - drawFrame / plotCurve: 画坐标轴网格与函数曲线
   纯前端，无依赖。支持 + - * / ^ % 与 sin cos tan asin acos atan sqrt abs exp ln log。
*/
(function () {
  'use strict';

  function tokenize(s) {
    var out = [], i = 0, n = s.length;
    var isDig = function (c) { return c >= '0' && c <= '9'; };
    var isId = function (c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'); };
    while (i < n) {
      var c = s[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      if (isDig(c) || (c === '.' && isDig(s[i + 1]))) {
        var num = '';
        while (i < n && (isDig(s[i]) || s[i] === '.')) { num += s[i]; i++; }
        out.push({ t: 'num', v: parseFloat(num) });
        continue;
      }
      if (isId(c)) {
        var id = '';
        while (i < n && isId(s[i])) { id += s[i]; i++; }
        out.push({ t: 'id', v: id });
        continue;
      }
      if ('+-*/^%()'.indexOf(c) >= 0) { out.push({ t: 'op', v: c }); i++; continue; }
      throw new Error('无法识别的字符: ' + c);
    }
    return out;
  }

  function toRPN(tokens) {
    var out = [], op = [];
    var prec = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, 'u': 3, '^': 4 };
    var right = { '^': true, 'u': true };
    var prevType = 'start';
    tokens.forEach(function (tk) {
      if (tk.t === 'num') { out.push(tk); prevType = 'val'; }
      else if (tk.t === 'id') { out.push(tk); prevType = 'val'; }
      else if (tk.t === 'op') {
        if (tk.v === '(') { op.push(tk); prevType = 'start'; }
        else if (tk.v === ')') {
          while (op.length && op[op.length - 1].v !== '(') out.push(op.pop());
          if (!op.length) throw new Error('括号不匹配');
          op.pop(); prevType = 'val';
        } else {
          var o = tk.v;
          if (o === '-' && (prevType === 'start' || prevType === 'op' && op[op.length - 1].v === '('))
            o = 'u';
          while (op.length) {
            var top = op[op.length - 1];
            if (top.v === '(') break;
            if ((prec[top.v] > prec[o]) || (prec[top.v] === prec[o] && !right[o])) {
              out.push(op.pop());
            } else break;
          }
          op.push({ t: 'op', v: o });
          prevType = 'op';
        }
      }
    });
    while (op.length) {
      var t = op.pop();
      if (t.v === '(') throw new Error('括号不匹配');
      out.push(t);
    }
    return out;
  }

  var FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp,
    ln: Math.log, log: function (x) { return Math.log(x) / Math.LN10; },
    sign: function (x) { return x > 0 ? 1 : (x < 0 ? -1 : 0); }
  };

  function evalRPN(rpn, x, p) {
    var st = [];
    for (var i = 0; i < rpn.length; i++) {
      var tk = rpn[i];
      if (tk.t === 'num') st.push(tk.v);
      else if (tk.t === 'id') {
        var v = tk.v;
        if (v === 'x') st.push(x);
        else if (v === 'a') st.push(p.a);
        else if (v === 'b') st.push(p.b);
        else if (v === 'c') st.push(p.c);
        else if (v === 'pi') st.push(Math.PI);
        else if (v === 'e') st.push(Math.E);
        else if (FUNCS[v] !== undefined) { if (st.length < 1) throw new Error('函数缺少参数'); var a = st.pop(); st.push(FUNCS[v](a)); }
        else throw new Error('未知符号: ' + v);
      } else if (tk.t === 'op') {
        if (tk.v === 'u') {
          if (st.length < 1) throw new Error('缺少操作数');
          st.push(-st.pop());
        } else {
          if (st.length < 2) throw new Error('缺少操作数');
          var b = st.pop(), a2 = st.pop();
          st.push(applyBin(tk.v, a2, b));
        }
      }
    }
    if (st.length !== 1) throw new Error('表达式有误');
    return st[0];
  }

  function applyBin(o, a, b) {
    switch (o) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return a / b;
      case '%': return a % b;
      case '^': return Math.pow(a, b);
    }
    throw new Error('未知运算符');
  }

  function compile(expr) {
    try {
      var rpn = toRPN(tokenize(expr));
      // 预热一次，捕获错误
      evalRPN(rpn, 1, { a: 1, b: 1, c: 1 });
      return {
        error: null,
        fn: function (x, p) { return evalRPN(rpn, x, p || { a: 0, b: 0, c: 0 }); }
      };
    } catch (e) {
      return { error: e.message || '解析失败' };
    }
  }

  // ---------- 画布 ----------
  function setup(canvas, h) {
    var W = canvas.clientWidth || canvas.parentNode.clientWidth || 600;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, W: W, H: h };
  }

  function niceStep(range, target) {
    var raw = range / target;
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var norm = raw / mag;
    var step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
    return step * mag;
  }

  function drawFrame(ctx, W, H, xmin, xmax, ymin, ymax, opts) {
    opts = opts || {};
    var col = opts.axis || '#274a6b';
    var gcol = opts.grid || 'rgba(111,168,220,.10)';
    var tcol = opts.text || '#7f93ad';
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a1522';
    ctx.fillRect(0, 0, W, H);
    var sx = function (x) { return (x - xmin) / (xmax - xmin) * W; };
    var sy = function (y) { return H - (y - ymin) / (ymax - ymin) * H; };

    var gx = niceStep(xmax - xmin, 10), gy = niceStep(ymax - ymin, 6);
    ctx.font = '11px ui-monospace,monospace';
    ctx.lineWidth = 1;
    for (var gxv = Math.ceil(xmin / gx) * gx; gxv <= xmax; gxv += gx) {
      var px = sx(gxv);
      ctx.strokeStyle = gcol; ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
      if (Math.abs(gxv) > 1e-9) { ctx.fillStyle = tcol; ctx.fillText(round(gxv), px + 3, Math.min(Math.max(sy(0), 12), H - 4)); }
    }
    for (var gyv = Math.ceil(ymin / gy) * gy; gyv <= ymax; gyv += gy) {
      var py = sy(gyv);
      ctx.strokeStyle = gcol; ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
      if (Math.abs(gyv) > 1e-9) { ctx.fillStyle = tcol; ctx.fillText(round(gyv), Math.min(Math.max(sx(0), 4), W - 28), py - 3); }
    }
    // 坐标轴
    ctx.strokeStyle = col; ctx.lineWidth = 1.4;
    if (ymin < 0 && ymax > 0) { var ax = sx(0); ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.stroke(); }
    if (xmin < 0 && xmax > 0) { var ay = sy(0); ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(W, ay); ctx.stroke(); }
    return { sx: sx, sy: sy };
  }

  function round(v) {
    var r = Math.round(v * 100) / 100;
    return ('' + r);
  }

  function plotCurve(ctx, map, fn, xmin, xmax, color) {
    ctx.strokeStyle = color || '#a8d0ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    var first = true, prevY = 0;
    for (var px = 0; px <= map.W; px++) {
      var x = xmin + px / map.W * (xmax - xmin);
      var y = fn(x);
      if (!isFinite(y)) { first = true; continue; }
      var py = map.sy(y);
      if (first) { ctx.moveTo(px, py); first = false; }
      else {
        if (Math.abs(py - prevY) > map.H * 1.5) { ctx.moveTo(px, py); }
        else ctx.lineTo(px, py);
      }
      prevY = py;
    }
    ctx.stroke();
  }

  function drawPoint(ctx, map, x, y, color) {
    if (!isFinite(x) || !isFinite(y)) return;
    var px = map.sx(x), py = map.sy(y);
    ctx.fillStyle = color || '#caa14a';
    ctx.beginPath(); ctx.arc(px, py, 4, 0, 7); ctx.fill();
  }

  window.MathPlot = {
    compile: compile, setup: setup, drawFrame: drawFrame, plotCurve: plotCurve, drawPoint: drawPoint, niceStep: niceStep, round: round
  };
})();
