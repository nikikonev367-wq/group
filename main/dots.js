/* Крапки: рушій для сцен, у яких кожна крапка щось рахує (заявку, людину, 10 000 гривень).
   Малює через WebGL, а без нього через звичайний canvas. Крапки не зникають і не з'являються:
   вони переходять із розкладки в розкладку, тому на екрані завжди видно, звідки взялося число.

   var f = new Dots(canvas, 1600);
   f.set(function (i, o) { o.x = …; o.y = …; o.r = …; o.c = Dots.rgb('#FF5A2B'); o.wait = …; });
   Коли все стало на місця, рушій засинає і не витрачає батарею. */
(function (w) {
  'use strict';

  function rgb(h) {
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function rng(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(n, seed, from) {
    var a = [], r = rng(seed || 1), i, j, t;
    for (i = 0; i < n; i++) a[i] = i + (from || 0);
    for (i = n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  var VS = 'attribute vec3 p;attribute vec4 c;uniform vec3 s;varying vec4 v;varying float r;' +
    'void main(){gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,0.,1.);r=p.z*s.z;gl_PointSize=2.*r+2.;v=c;}';
  var FS = 'precision mediump float;varying vec4 v;varying float r;' +
    'void main(){vec2 q=(gl_PointCoord-.5)*(2.*r+2.);float a=clamp(r+.5-length(q),0.,1.)*clamp(r*2.,0.,1.)*v.a;gl_FragColor=vec4(v.rgb*a,a);}';

  function Dots(cv, n, o) {
    this.cv = cv; this.n = n; this.o = o || {};
    var F = Float32Array;
    this.x = new F(n); this.y = new F(n); this.vx = new F(n); this.vy = new F(n); this.r = new F(n);
    this.tx = new F(n); this.ty = new F(n); this.tr = new F(n);
    this.col = new F(n * 4); this.tcol = new F(n * 4); this.alt = new F(n * 3); this.glow = new F(n);
    this.px = new F(n); this.py = new F(n); this.pr = new F(n); this.pcol = new F(n * 4); this.pfall = new Uint8Array(n);
    this.wait = new F(n); this.fall = new Uint8Array(n); this.k = new F(n);
    var r = rng(11);
    for (var i = 0; i < n; i++) { this.k[i] = 34 + r() * 40; this.wait[i] = -1; }
    this.buf = new F(n * 7);
    this.noise = 0; this.ptr = null; this.wave = null; this.on = false; this.raf = 0; this.last = 0; this.t = 0;
    this.still = !!this.o.still;
    this.rad = this.o.radius || 90; this.push = this.o.push === undefined ? 2600 : this.o.push;
    this.tick = this.tick.bind(this);
    this.gl = this.o.no3d ? null : this.setupGL();
    if (!this.gl) this.g2 = cv.getContext('2d');
    this.size();
  }
  var P = Dots.prototype;

  P.setupGL = function () {
    var gl, cv = this.cv, self = this;
    try { gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: !!this.o.keep }); } catch (e) { }
    if (!gl) return null;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    function build() {
      var p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      var a = gl.getAttribLocation(p, 'p'), c = gl.getAttribLocation(p, 'c');
      gl.enableVertexAttribArray(a); gl.enableVertexAttribArray(c);
      gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(c, 4, gl.FLOAT, false, 28, 12);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
      self.us = gl.getUniformLocation(p, 's');
      self.cap = (gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) || [1, 64])[1];
      return true;
    }
    if (!build()) return null;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.lost = true; });
    cv.addEventListener('webglcontextrestored', function () { self.lost = false; build(); self.size(); self.wake(); });
    return gl;
  };

  P.size = function () {
    var W = this.cv.clientWidth || 300, H = this.cv.clientHeight || 300, dpr = Math.min(w.devicePixelRatio || 1, this.o.dpr || 2);
    var ch = W !== this.W || H !== this.H || dpr !== this.dpr;
    this.W = W; this.H = H; this.dpr = dpr;
    if (ch) {
      this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
      if (this.gl) { this.gl.viewport(0, 0, this.cv.width, this.cv.height); this.gl.uniform3f(this.us, W, H, dpr); }
    }
    this.rmax = this.gl ? (this.cap - 2) / 2 / dpr : 999;
    return ch;
  };

  /* Нова розкладка. fn(i, o): x, y, r, c (rgb 0…1), a, alt (колір під курсором), wait (секунди), fall (падає замість плавного руху) */
  P.set = function (fn, now) {
    var o = {}, i, j, n = this.n;
    for (i = 0; i < n; i++) {
      o.x = this.px[i]; o.y = this.py[i]; o.r = 0; o.c = null; o.a = 1; o.alt = null; o.wait = 0; o.fall = 0;
      fn(i, o);
      this.px[i] = o.x; this.py[i] = o.y; this.pr[i] = Math.min(o.r, this.rmax); this.pfall[i] = o.fall ? 1 : 0;
      j = i * 4;
      if (o.c) { this.pcol[j] = o.c[0]; this.pcol[j + 1] = o.c[1]; this.pcol[j + 2] = o.c[2]; }
      this.pcol[j + 3] = o.a;
      j = i * 3;
      var al = o.alt || o.c;
      if (al) { this.alt[j] = al[0]; this.alt[j + 1] = al[1]; this.alt[j + 2] = al[2]; }
      this.wait[i] = now || this.still ? 0 : Math.max(0, o.wait);
    }
    if (now || this.still) this.settle();
    this.wake();
  };
  P.take = function (i) {
    var j = i * 4;
    this.tx[i] = this.px[i]; this.ty[i] = this.py[i]; this.tr[i] = this.pr[i]; this.fall[i] = this.pfall[i];
    this.tcol[j] = this.pcol[j]; this.tcol[j + 1] = this.pcol[j + 1]; this.tcol[j + 2] = this.pcol[j + 2]; this.tcol[j + 3] = this.pcol[j + 3];
    this.wait[i] = -1;
  };
  P.settle = function () {
    for (var i = 0; i < this.n; i++) {
      this.take(i); this.fall[i] = 0;
      this.x[i] = this.tx[i]; this.y[i] = this.ty[i]; this.r[i] = this.tr[i]; this.vx[i] = this.vy[i] = 0;
    }
    this.col.set(this.tcol);
  };
  /* Поставити крапки в початкове місце без руху (наприклад, над екраном перед дощем) */
  P.place = function (fn) {
    var o = {};
    for (var i = 0; i < this.n; i++) {
      o.x = this.x[i]; o.y = this.y[i]; o.r = this.r[i]; o.c = null; o.a = 1;
      fn(i, o); this.x[i] = this.tx[i] = this.px[i] = o.x; this.y[i] = this.ty[i] = this.py[i] = o.y; this.r[i] = this.tr[i] = o.r; this.vx[i] = this.vy[i] = 0; this.fall[i] = 0;
      if (o.c) { this.col[i * 4] = o.c[0]; this.col[i * 4 + 1] = o.c[1]; this.col[i * 4 + 2] = o.c[2]; }
      this.col[i * 4 + 3] = o.a;
    }
    this.tcol.set(this.col); this.pcol.set(this.col);
  };

  P.step = function (dt) {
    var n = this.n, i, j, e = 0, ptr = this.ptr, R = this.rad, R2 = R * R, G = 2600, nz = this.noise, T = this.t,
      kc = 1 - Math.exp(-dt * 7), kr = 1 - Math.exp(-dt * 9), gd = Math.exp(-dt * 1.7), wv = this.wave, moving = 0;
    if (wv) { wv.t += dt; if (wv.t > wv.d) this.wave = wv = null; }
    var wx = wv ? wv.from + (wv.to - wv.from) * (wv.t / wv.d) : 0;
    for (i = 0; i < n; i++) {
      if (this.wait[i] >= 0) { this.wait[i] -= dt; if (this.wait[i] <= 0) this.take(i); else moving = 1; }
      var x = this.x[i], y = this.y[i], vx = this.vx[i], vy = this.vy[i], k = this.k[i], tx = this.tx[i], ty = this.ty[i];
      if (this.fall[i]) {
        vy += G * dt; vx += ((tx - x) * 30 - vx * 9) * dt;
        y += vy * dt; x += vx * dt;
        if (y >= ty && vy > 0) { y = ty; if (vy < 170) { this.fall[i] = 0; vy = 0; } else vy *= -.24; }
        moving = 1;
      } else {
        if (nz) { tx += Math.sin(T * 13 + i * 1.7) * nz * (.4 + (i % 7) / 7); ty += Math.cos(T * 11 + i * 2.3) * nz * (.4 + (i % 5) / 5); }
        var ax = (tx - x) * k - vx * 10.5, ay = (ty - y) * k - vy * 10.5;
        if (ptr) {
          var dx = x - ptr.x, dy = y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) { var dd = Math.sqrt(d2) + .01, f = 1 - dd / R; f = f * f * this.push; ax += dx / dd * f; ay += dy / dd * f; }
        }
        vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
      }
      this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy;
      this.r[i] += (this.tr[i] - this.r[i]) * kr;
      j = i * 4;
      this.col[j] += (this.tcol[j] - this.col[j]) * kc; this.col[j + 1] += (this.tcol[j + 1] - this.col[j + 1]) * kc;
      this.col[j + 2] += (this.tcol[j + 2] - this.col[j + 2]) * kc; this.col[j + 3] += (this.tcol[j + 3] - this.col[j + 3]) * kc;
      var g = this.glow[i] * gd;
      if (ptr && this.o.reveal) { var gx = x - ptr.x, gy = y - ptr.y, gg = 1 - Math.sqrt(gx * gx + gy * gy) / (R * 1.55); if (gg > 0) { gg = Math.min(1, gg * 1.7); if (gg > g) g = gg; } }
      if (wv) { var q = Math.abs(x + y * .35 - wx) / wv.w; if (q < 1) { q = 1 - q * q; if (q > g) g = q; } }
      this.glow[i] = g < .004 ? 0 : g;
      var m = Math.abs(vx) + Math.abs(vy) + Math.abs(this.tr[i] - this.r[i]) * 8 + Math.abs(tx - x) + Math.abs(ty - y) + g * 9 + Math.abs(this.tcol[j] - this.col[j]) * 60 + Math.abs(this.tcol[j + 2] - this.col[j + 2]) * 60 + Math.abs(this.tcol[j + 3] - this.col[j + 3]) * 60;
      if (m > e) e = m;
    }
    return moving || nz || wv || ptr ? 99 : e;
  };

  P.draw = function () {
    var n = this.n, b = this.buf, i, j, k, g;
    if (this.gl) {
      if (this.lost) return;
      for (i = 0; i < n; i++) {
        j = i * 7; k = i * 4; g = this.glow[i];
        b[j] = this.x[i]; b[j + 1] = this.y[i]; b[j + 2] = this.r[i];
        b[j + 3] = this.col[k] + (this.alt[i * 3] - this.col[k]) * g;
        b[j + 4] = this.col[k + 1] + (this.alt[i * 3 + 1] - this.col[k + 1]) * g;
        b[j + 5] = this.col[k + 2] + (this.alt[i * 3 + 2] - this.col[k + 2]) * g;
        b[j + 6] = this.col[k + 3];
      }
      var gl = this.gl;
      gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferData(gl.ARRAY_BUFFER, b, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, n);
      return;
    }
    var c = this.g2, D = this.dpr;
    if (!c) return;
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, this.W, this.H);
    for (i = 0; i < n; i++) {
      if (this.r[i] < .15) continue;
      k = i * 4; g = this.glow[i];
      c.fillStyle = 'rgba(' + Math.round((this.col[k] + (this.alt[i * 3] - this.col[k]) * g) * 255) + ',' + Math.round((this.col[k + 1] + (this.alt[i * 3 + 1] - this.col[k + 1]) * g) * 255) + ',' + Math.round((this.col[k + 2] + (this.alt[i * 3 + 2] - this.col[k + 2]) * g) * 255) + ',' + this.col[k + 3].toFixed(2) + ')';
      c.beginPath(); c.arc(this.x[i], this.y[i], this.r[i], 0, 6.2832); c.fill();
    }
  };

  P.tick = function (ts) {
    this.raf = 0;
    if (!this.on) return;
    var dt = Math.min(.05, (ts - (this.last || ts)) / 1000), e = 99;
    this.last = ts;
    while (dt > 0) { var h = Math.min(dt, 1 / 110); this.t += h; e = this.step(h); dt -= h; }
    this.draw();
    if (e > .35) this.raf = w.requestAnimationFrame(this.tick);
    else this.last = 0;
  };
  P.wake = function () { if (this.on && !this.raf) { this.last = 0; this.raf = w.requestAnimationFrame(this.tick); } };
  P.start = function () { if (!this.on) { this.on = true; this.wake(); } };
  P.stop = function () { this.on = false; if (this.raf) { w.cancelAnimationFrame(this.raf); this.raf = 0; } this.last = 0; };
  P.sweep = function (d) { if (this.still || this.wave) return; this.wave = { t: 0, d: d || 1.9, from: -120, to: this.W + this.H * .35 + 120, w: Math.max(70, this.W * .11) }; this.wake(); };

  /* Крапки помітні лише тоді, коли сцена на екрані */
  P.watch = function (el) {
    var self = this;
    if (!('IntersectionObserver' in w)) { this.start(); return; }
    new IntersectionObserver(function (en) { if (en[0].isIntersecting) self.start(); else self.stop(); }, { rootMargin: '10% 0px' }).observe(el || this.cv);
  };
  /* Вказівник або палець розсуває крапки; прокрутку сторінки це не блокує */
  P.hover = function (el) {
    var self = this, cv = this.cv, off;
    function at(e) { var b = cv.getBoundingClientRect(); self.ptr = { x: e.clientX - b.left, y: e.clientY - b.top }; self.wake(); }
    function out() { self.ptr = null; self.wake(); }
    el.addEventListener('pointermove', function (e) { at(e); clearTimeout(off); if (e.pointerType !== 'mouse') off = setTimeout(out, 700); }, { passive: true });
    el.addEventListener('pointerdown', function (e) { at(e); if (e.pointerType !== 'mouse') { clearTimeout(off); off = setTimeout(out, 700); } }, { passive: true });
    el.addEventListener('pointerleave', out); el.addEventListener('pointercancel', out);
  };

  /* ---------- розкладки ---------- */

  /* Купа: крапки падають і скочуються туди, де нижче. Повертає [x, y] у порядку падіння. */
  Dots.heap = function (n, W, H, r, spread, seed) {
    var rnd = rng(seed || 5), cell = 2 * r, cols = {}, out = [];
    function rest(x) {
      var best = r, c = Math.floor(x / cell), a, p, q, dx, yy;
      for (a = c - 1; a <= c + 1; a++) {
        p = cols[a]; if (!p) continue;
        for (q = Math.max(0, p.length - 10); q < p.length; q++) {
          dx = Math.abs(p[q][0] - x);
          if (dx < cell) { yy = p[q][1] + Math.sqrt(cell * cell - dx * dx); if (yy > best) best = yy; }
        }
      }
      return best;
    }
    for (var i = 0; i < n; i++) {
      var x = Math.max(r, Math.min(W - r, spread(rnd))), y = rest(x), s = r * .5;
      for (var t = 0; t < 40; t++) {
        var l = rest(Math.max(r, x - s)), g = rest(Math.min(W - r, x + s));
        if (l < y - .15 && l <= g) { x = Math.max(r, x - s); y = l; } else if (g < y - .15) { x = Math.min(W - r, x + s); y = g; } else break;
      }
      var key = Math.floor(x / cell);
      (cols[key] = cols[key] || []).push([x, y]);
      out.push([x, H - y]);
    }
    return out;
  };
  Dots.gauss = function (rnd) { return Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()); };
  /* Соняшник: щільний диск із n крапок */
  Dots.disc = function (i, n, R) { var a = i * 2.399963, q = R * Math.sqrt((i + .5) / n); return [Math.cos(a) * q, Math.sin(a) * q]; };
  /* Найбільший крок сітки, за якого n крапок уміщаються в прямокутник */
  Dots.fit = function (n, W, H) {
    var g = Math.sqrt(W * H / n), c = Math.max(1, Math.floor(W / g));
    while (Math.ceil(n / c) * g > H) { g *= .985; c = Math.max(1, Math.floor(W / g)); }
    return { g: g, c: c, rows: Math.ceil(n / c), x: (W - c * g) / 2 };
  };

  Dots.rgb = rgb; Dots.rng = rng; Dots.shuffle = shuffle;
  w.Dots = Dots;
})(window);
