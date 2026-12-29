/* 새 보기 방식(RING · STACK · DRIFT). discography.js 가 정해진 순간마다 불러 쓴다. */
(function () {
  var REL = window.DISCO.releases, N = REL.length, api, now = 'shelf';
  var MO = document.documentElement.classList.contains('mo');
  var V = {};                              /* 보기 방식 이름 → { html, show, hide, focus } */
  var $ = function (s) { return document.querySelector(s); };
  function mod(i) { return ((i % N) + N) % N; }
  function mob() { return document.body.dataset.view === 'mobile'; }

  /* 커버를 작은 그림으로 한 번만 줄여 두고 여러 카드가 나눠 쓴다 */
  var small;
  function covers() {
    if (small) return small;
    var css = document.head.appendChild(document.createElement('style')).sheet;
    return small = Promise.all(REL.map(function (r, i) {
      return new Promise(function (ok) {
        var im = new Image();
        im.onerror = ok;
        im.onload = function () {
          var c = document.createElement('canvas'); c.width = c.height = 640; c.getContext('2d').imageSmoothingQuality = 'high';
          c.getContext('2d').drawImage(im, 0, 0, 640, 640);
          var t = document.createElement('canvas'); t.width = t.height = 1; t = t.getContext('2d', { willReadFrequently: true });
          t.drawImage(c, 0, 503, 640, 137, 0, 0, 1, 1); var q = t.getImageData(0, 0, 1, 1).data;       /* 옆면 색은 커버 아랫부분에서 */
          css.insertRule('.cs' + i + '{background:rgb(' + q[0] + ',' + q[1] + ',' + q[2] + ');color:' + (.3 * q[0] + .59 * q[1] + .11 * q[2] > 128 ? '#0A0A0A' : '#fff') + '}');
          var g = c; [140, 48, 18, 60, 180].forEach(function (z) { var n = document.createElement('canvas'), x = n.getContext('2d'); n.width = n.height = z; x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, z, z); g = n; });   /* STACK 에서 초점 밖 앨범에 쓰는 흐린 그림 */
          css.insertRule('.sk .cv' + i + '::after{background-image:linear-gradient(var(--sv),var(--sv)),url(' + g.toDataURL('image/jpeg', .8) + ')}');
          c.toBlob(function (b) { b = URL.createObjectURL(b); css.insertRule('.cv' + i + '{background-image:url(' + b + ')}'); css.insertRule('.sk .sk-c.op .cv' + i + '{background-image:url("' + r.cover + '"),url(' + b + ')}'); ok(); }, 'image/jpeg', .92);
        };
        im.src = r.cover;
      });
    }));
  }

  /* 피처링 커버: 작은 그림을 먼저 깔고 그 위에 큰 그림(업스케일)을 얹는다 */
  function big(f) { return 'assets/covers/feat-lg/' + f.id + '.webp'; }
  function bigImg(f, E) { return '<img src="' + E(big(f)) + '" alt="" draggable="false" data-sm="1" style="background:url(&quot;' + E(f.cover) + '&quot;) center/cover">'; }
  document.addEventListener('error', function (e) { var t = e.target; if (t.dataset && t.dataset.sm) { t.removeAttribute('data-sm'); t.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; } }, true);

  /* 모바일 GRID: 처음엔 네 줄만 */
  function gridFold() {
    var g = document.getElementById('dg-grid'), b = document.createElement('button'), all = false;
    b.type = 'button'; b.className = 'more-more gx'; g.appendChild(b);
    function set() { g.classList.toggle('all', all); b.textContent = all ? '접기 ↑' : '전체 ' + N + '장 보기 ↓'; b.setAttribute('aria-expanded', String(all)); }
    b.onclick = function (e) { e.stopPropagation(); all = !all; set(); if (!all) document.getElementById('dg-modes').scrollIntoView({ behavior: MO ? 'smooth' : 'auto', block: 'center' }); };
    set();
  }

  /* ── RING: 카드가 원의 중심을 향해 서 있는 고리 ── */
  var ring = V.ring = (function () {
    var el, w, deck, thumb, year, reps, M, step, R, tilt, p = 0, goal = 0, v = 0, wind = 0, face = 0, near = [], auto = false, raf = 0, last = 0, seen = false, drag, shown = -1, open = false;
    function html() {
      return '<div class="dg-view rg" id="dg-ring"><div class="rg-w"><div class="rg-r"></div></div>' +
        '<button class="rg-t" type="button" tabindex="-1"><span></span><em style="font-style:normal"></em></button>' +
        '<div class="rg-s"><button type="button" data-a="0" aria-pressed="true">Scroll</button><button type="button" data-a="1" aria-pressed="false">Animate</button></div>' +
        '<div class="rg-y" aria-hidden="true">' + '<b></b>'.repeat(4) + '</div></div>';
    }
    function init() {
      el = $('#dg-ring'); w = el.querySelector('.rg-w'); deck = w.firstChild; thumb = el.querySelector('.rg-t'); year = el.querySelectorAll('.rg-y b');
      year.forEach(function (b) { b.textContent = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9'; });
      thumb.onclick = function () { api.tracks(!api.state.open); };
      el.querySelector('.rg-s').onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        auto = b.dataset.a === '1'; mark(); if (!auto) goal = Math.round(p); go();
      };
      el.addEventListener('pointerdown', function (e) { if (e.button || e.target.closest('button')) return; drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, t: e.timeStamp, c: e.target.closest('.rg-c'), id: e.pointerId }; v = 0; });
      addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.on) { if (Math.abs(e.clientX - drag.x0) < 6) return; drag.on = true; drag.x = e.clientX; el.classList.add('is-drag'); auto = false; mark(); try { el.setPointerCapture(e.pointerId); } catch (_) {} }
        var d = -(e.clientX - drag.x) / (R * 1.7) / (step * Math.PI / 180), dt = Math.max(8, e.timeStamp - drag.t);
        p += d; v = v * .5 + d / dt * 16 * .5; drag.x = e.clientX; drag.t = e.timeStamp; go();
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag; drag = null; el.classList.remove('is-drag');
        if (d.on) { if (e.timeStamp - d.t > 90) v = 0; goal = Math.round(p + v * 14); v = 0; }
        else if (e.type === 'pointerup' && Math.abs(e.clientY - d.y0) < 8 && d.c) { var k = +d.c.dataset.k; if (mod(k) === mod(Math.round(p)) && Math.abs(goal - p) < .4) api.tracks(!api.state.open); goal = k + M * Math.round((p - k) / M); }
        go();
      }
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
      /* 마우스를 올린 카드는 왼쪽 위 그림에 먼저 보인다 */
      el.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || drag || !(e.movementX || e.movementY)) return; var c = e.target.closest('.rg-c'); hot(c); paint(c ? +c.dataset.k % N : mod(Math.round(p))); });
      el.addEventListener('pointerleave', function () { hot(null); paint(mod(Math.round(p))); });
      new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) go(); }).observe(el);
      new ResizeObserver(function () { if (open) size(); }).observe(api.stage);
    }
    var hotC;
    function hot(c) { if (hotC === c) return; if (hotC) hotC.classList.remove('at'); hotC = c; if (c) c.classList.add('at'); el.classList.toggle('peek', !!c && +c.dataset.k % N !== mod(Math.round(p))); }
    function mark() { el.querySelectorAll('.rg-s button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.a === '1') === auto)); }); }
    var wide = 0;
    function size() {
      var W = api.stage.clientWidth, m = mob(); if (W === wide || !W) return; wide = W;
      R = m ? W * .36 : Math.min(W * .25, 330); tilt = m ? 17 : 15; reps = 2;
      var s = m ? R * .42 : R * .27;
      if (M !== N * reps) {
        M = N * reps; step = 360 / M; var h = '';
        for (var k = 0; k < M; k++) h += '<div class="rg-c" data-k="' + k + '" style="--a:' + (k * step) + 'deg"><i class="cv' + k % N + '"></i><i class="cv' + k % N + '"></i><b class="cs' + k % N + '"></b><b class="cs' + k % N + '"></b></div>';
        deck.innerHTML = h; near = [];
      }
      el.style.setProperty('--rr', R + 'px'); el.style.setProperty('--sc', m ? 1 / 1.6 : 1 / 1.4); el.style.setProperty('--cs', s * (m ? 1.6 : 1.4) + 'px'); el.style.setProperty('--th', (m ? .8 * 1.6 : 1.2 * 1.4) + 'px'); el.style.setProperty('--rp', R * 1.75 + 'px');
      var cy = m ? 92 + R * .4 : 108 + R * .3; el.style.setProperty('--cy', cy + 'px');
      api.stage.style.setProperty('--rh', Math.round(cy + R * (m ? 1.2 : .95) + (m ? 96 : 62)) + 'px');
      draw();
    }
    /* 정면에 온 앨범은 앞으로 돌아서고, 양옆은 그만큼 비켜선다 */
    function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function draw() {
      var f = p + wind, c = Math.round(f), was = near, i, n = mob() ? 1.5 : 1.62, sc = mob() ? 1 / 1.6 : 1 / 1.4; near = [];
      w.style.transform = 'rotateX(' + -tilt + 'deg) rotateY(' + (-90 - f * step) + 'deg)';
      if (face > .002) for (i = c - 13; i <= c + 13; i++) {
        var u = i - f, a = Math.abs(u), k = ((i % M) + M) % M, t = face * smooth(1 - a), s = face * (u < 0 ? -1 : 1) * 14 * Math.min(1, a) * (1 - smooth((a - 1) / 12));
        near.push(k);
        deck.children[k].style.transform = 'rotateY(' + (k * step + s).toFixed(2) + 'deg) translateX(' + (R * (1 + .06 * t)).toFixed(1) + 'px) rotateY(' + (90 * t).toFixed(2) + 'deg) rotateX(' + (tilt * t).toFixed(2) + 'deg) scale(' + (sc * (1 + (n - 1) * t)).toFixed(4) + ')';
      }
      was.forEach(function (k) { if (near.indexOf(k) < 0) deck.children[k].style.transform = ''; });
    }
    function paint(i) {
      if (i === shown) return; shown = i; var r = REL[i], s = thumb.firstChild;
      var n = document.createElement('i'); n.className = 'cv' + i; s.appendChild(n); while (s.childNodes.length > 2) s.firstChild.remove();
      thumb.lastChild.textContent = r.title; thumb.setAttribute('aria-label', r.title + ' 트랙 보기');
      String(r.year).split('').forEach(function (d, j) { year[j].style.setProperty('--dn', d); });
    }
    function go() { if (hotC && Math.abs(goal - p) > .4) hot(null); if (!raf && open && seen) { last = 0; raf = requestAnimationFrame(tick); } }
    function tick(t) {
      raf = 0; if (!open || !seen || document.hidden) return;
      var dt = last ? Math.min(3, (t - last) / 16.7) : 1, busy = !!(drag && drag.on); last = t;
      if (auto && !drag) { p += .011 * dt; goal = p; busy = true; }
      else if (!drag) { var d = goal - p; if (Math.abs(d) > .002) { p += d * (1 - Math.pow(MO ? .9 : 0, dt)); busy = true; } else p = goal; }
      if (Math.abs(wind) > .01) { wind *= Math.pow(.94, dt); busy = true; } else wind = 0;
      var to = el.classList.contains('ok') && Math.abs(wind) < 1 && Math.abs(goal - p) < 5 ? 1 : 0;
      if (Math.abs(to - face) > .004) { face += (to - face) * (1 - Math.pow(MO ? .89 : 0, dt)); busy = true; } else face = to;
      draw();
      var i = mod(Math.round(p));
      if (!hotC) paint(i);
      if (i !== api.state.focus && (auto || Math.abs(goal - p) < .4) && !drag) api.setFocus(i, true);
      if (busy) raf = requestAnimationFrame(tick);
    }
    return {
      html: html, init: init,
      show: function () {
        open = true; covers(); p = goal = api.state.focus; wide = 0; size(); shown = -1; paint(mod(p));
        el.classList.remove('in', 'ok'); el.offsetWidth; el.classList.add('in'); setTimeout(function () { el.classList.add('ok'); go(); }, MO ? 1500 : 0); face = 0;
        if (MO) wind = -7; draw(); seen = true; go();
      },
      hide: function () { open = false; drag = null; auto = false; mark(); },
      focus: function (i) {
        if (!open || (auto && mod(Math.round(p)) === i)) return;
        if (auto) { auto = false; mark(); goal = p; } hot(null);
        if (mod(Math.round(goal)) !== i) { goal = i + N * Math.floor(Math.round(p) / N); go(); }   /* 1번↔30번도 한 칸이 아니라 발매 순서대로 돌아간다 */
      }
    };
  })();

  /* ── STACK: 눕혀 쌓은 음반. 눈높이 위는 아랫면이, 아래는 윗면이 보인다 ── */
  V.stack = (function () {
    var el, box, it, year, open = false, at = -1, gap, w, top0 = 34, mid = -1, raf = 0, native = window.CSS && CSS.supports('animation-timeline: view()');
    function dim() { it.forEach(function (c, k) { var o = at >= 0 && k !== at; c.classList.toggle('far', o); c.classList.toggle('nb', o && Math.abs(k - at) === 1); }); }
    function esc(s) { var d = document.createElement('i'); d.textContent = s; return d.innerHTML; }
    function html() {
      return '<div class="dg-view sk" id="dg-stack"><div class="sk-v"><div class="sk-y" aria-hidden="true"><div class="rg-y">' + '<b></b>'.repeat(4) + '</div></div><div class="sk-in">' + REL.map(function (r, i) {
        return '<div class="sk-c" data-k="' + i + '" role="button" tabindex="0" aria-expanded="false" aria-label="' + esc(r.title).replace(/"/g, '&quot;') + ', ' + r.year + '"><div class="sk-m"><i class="sk-t cv' + i + '"></i><i class="sk-u cv' + i + '"></i><span class="sk-s cs' + i + '"><b>' + esc(r.title) + '</b><em>' + esc(r.artist) + '</em></span></div></div>';
      }).join('') + '</div></div></div>';
    }
    function init() {
      el = $('#dg-stack'); box = el.querySelector('.sk-in'); it = [].slice.call(el.querySelectorAll('.sk-c')); year = el.querySelectorAll('.rg-y b');
      year.forEach(function (b) { b.textContent = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9'; });
      box.onclick = function (e) { var c = e.target.closest('.sk-c'); if (c) pick(+c.dataset.k); };
      box.onkeydown = function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var c = e.target.closest('.sk-c'); if (c) { e.preventDefault(); e.stopPropagation(); pick(+c.dataset.k); } };
      addEventListener('scroll', function () { go(); }, { passive: true });
      new ResizeObserver(function () { if (open) lay(); }).observe(api.stage);
    }
    function lay() {
      var W = api.stage.clientWidth, m = mob(); if (!W) return;
      w = m ? W * .82 : 430; gap = m ? 68 : 80;
      el.style.setProperty('--w', w + 'px'); el.style.setProperty('--h', (m ? 17 : 21) + 'px'); el.style.setProperty('--p', w * 1.45 + 'px');
      it.forEach(function (c, i) { c.style.setProperty('--y', top0 + i * gap + (at >= 0 && i > at ? w * .98 : 0) + 'px'); });
      var H = top0 + N * gap + (at >= 0 ? w * .98 : 0) + 44 + 'px'; el.style.height = H; el.style.setProperty('--sh', H); go();
    }
    /* 고른 뒤 다른 앨범 쪽으로 움직이면 저절로 집어넣는다 */
    var t0 = 0, base = 0, there = false;
    addEventListener('scroll', function () {
      if (!open || at < 0) return; var d = Math.abs(scrollY - base);
      if (!there) { there = d < 4 || performance.now() - t0 > 1200; if (d < 80 || !there) return; }
      if (d > 80) pick(at);
    }, { passive: true });
    function pick(i) {
      t0 = performance.now(); there = false;
      if (at >= 0) { it[at].classList.remove('op'); it[at].setAttribute('aria-expanded', 'false'); }
      var same = at === i; at = same ? -1 : i;
      if (same) { dim(); api.sheetOff(); lay(); return; }
      it[i].classList.add('op'); it[i].setAttribute('aria-expanded', 'true'); dim(); lay();
      api.setFocus(i, true); api.sheet();
      base = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, Math.round(el.getBoundingClientRect().top + scrollY + top0 + i * gap - (mob() ? 74 : 96))));
      scrollTo({ top: base, behavior: MO ? 'smooth' : 'auto' });
    }
    function go() { if (!raf && open) raf = requestAnimationFrame(tick); }
    function tick() {
      raf = 0; if (!open) return;
      var r = el.getBoundingClientRect(), eye = innerHeight * .5 - r.top;
      if (!native) box.style.transform = 'translateY(' + -Math.max(0, Math.min(r.height - innerHeight, -r.top)) + 'px)';
      var push = at >= 0 ? w * .98 : 0;
      it.forEach(function (c, k) { var y = top0 + k * gap + (k > at ? push : 0) - eye, off = Math.abs(y) > innerHeight * .5 + w * 1.1; if (c._o !== off) { c._o = off; c.style.visibility = off ? 'hidden' : ''; } });
      var i = Math.max(0, Math.min(N - 1, Math.round((eye - top0 - (at >= 0 && eye > top0 + (at + 1) * gap ? w * .98 : 0)) / gap)));
      if (i !== mid) { if (it[mid]) it[mid].classList.remove('mid'); mid = i; it[i].classList.add('mid'); String(REL[i].year).split('').forEach(function (d, j) { year[j].style.setProperty('--dn', d); }); }
    }
    return {
      html: html, init: init,
      show: function () {
        open = true; covers(); lay(); tick();
        el.classList.remove('in'); it.forEach(function (c, i) { c.style.setProperty('--n', i); c.style.setProperty('--f', (mid - i) * gap * .9 + 'px'); c.style.setProperty('--dl', Math.min(8, Math.abs(i - mid)) * 45 + 'ms'); }); el.offsetWidth; el.classList.add('in');
      },
      hide: function () { open = false; if (at >= 0) { it[at].classList.remove('op'); it[at].setAttribute('aria-expanded', 'false'); at = -1; } dim(); },
      focus: function () {}
    };
  })();

  /* ── DRIFT: 앞에서 뒤로 비스듬히 줄지어 선 음반. 고른 음반이 줄에서 옆으로 빠져나온다 ── */
  V.drift = (function () {
    var el, box, it, cap, year, open = false, seen = false, s, d, p = 0, goal = 0, v = 0, born = 0, drag, raf = 0, last = 0, shown = -1, wide = 0;
    var SX = .5, SY = .407;                          /* 한 칸 뒤로 갈 때 화면에서 오른쪽·위로 가는 비율 */
    function html() {
      return '<div class="dg-view dr" id="dg-drift"><p class="dr-t"><b></b><span></span></p><div class="dr-in"><div class="dr-w">' + REL.map(function (r, i) { return '<i class="dr-c cv' + i + '" data-k="' + i + '"></i>'; }).join('') + '</div></div><div class="rg-y" aria-hidden="true">' + '<b></b>'.repeat(4) + '</div></div>';
    }
    function init() {
      el = $('#dg-drift'); box = el.querySelector('.dr-in'); it = [].slice.call(el.querySelectorAll('.dr-c')); cap = el.querySelector('.dr-t'); year = el.querySelectorAll('.rg-y b');
      year.forEach(function (b) { b.textContent = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9'; });
      el.addEventListener('pointerdown', function (e) { if (e.button) return; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, c: e.target.closest('.dr-c'), id: e.pointerId }; v = 0; });
      addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.on) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return; drag.on = true; el.classList.add('is-drag'); try { el.setPointerCapture(e.pointerId); } catch (_) {} }
        var m = -((e.clientX - drag.x) * SX - (e.clientY - drag.y) * SY) / (SX * SX + SY * SY) / d, dt = Math.max(8, e.timeStamp - drag.t);
        p = Math.max(-.4, Math.min(N - .6, p + m)); v = v * .5 + m / dt * 8; drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; go();
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var g = drag; drag = null; el.classList.remove('is-drag');
        if (g.on) goal = lim(Math.round(p + (e.timeStamp - g.t > 90 ? 0 : v * 14)));
        else if (e.type === 'pointerup' && g.c) { var k = +g.c.dataset.k; if (k === api.state.focus && k === goal) api.tracks(!api.state.open); goal = k; }
        go();
      }
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
      new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) go(); }).observe(el);
      new ResizeObserver(function () { if (open) size(); }).observe(api.stage);
    }
    function lim(i) { return Math.max(0, Math.min(N - 1, i)); }
    function size() {
      var W = api.stage.clientWidth, m = mob(); if (!W || W === wide) return; wide = W;
      s = m ? W * .46 : 270; d = s * .56; el.style.setProperty('--s', s + 'px');
      api.stage.style.setProperty('--rh', (m ? 480 : 620) + 'px'); draw(1);
    }
    function ease(x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 4); }
    function draw(e) {
      var q = p;
      it.forEach(function (c, i) {
        var k = i - q, a = Math.abs(k), hide = a > 11;
        if (c._h !== hide) { c._h = hide; c.style.visibility = hide ? 'hidden' : ''; } if (hide) return;
        var out = Math.max(0, 1 - a), sp = Math.max(-1, Math.min(1, k)) * .35; out = out * out * (3 - 2 * out);
        c.style.transform = 'translate3d(' + (out * s * (mob() ? .62 : .8) * e).toFixed(1) + 'px,' + (-out * s * .06).toFixed(1) + 'px,' + (-(k + sp) * d * (.12 + .88 * e)).toFixed(1) + 'px)';
      });
    }
    function paint(i) {
      if (i === shown) return; shown = i; var r = REL[i];
      cap.firstChild.textContent = r.title; cap.lastChild.textContent = r.artist;
      if (MO) { cap.style.animation = 'none'; cap.offsetWidth; cap.style.animation = ''; }
      String(r.year).split('').forEach(function (x, j) { year[j].style.setProperty('--dn', x); });
    }
    function go() { if (!raf && open && seen) { last = 0; raf = requestAnimationFrame(tick); } }
    function tick(t) {
      raf = 0; if (!open || !seen || document.hidden) return;
      var dt = last ? Math.min(3, (t - last) / 16.7) : 1, busy = !!(drag && drag.on), e = MO ? ease((performance.now() - born) / 1300) : 1; last = t;
      if (!drag || !drag.on) { var g = goal - p; if (Math.abs(g) > .002) { p += g * (1 - Math.pow(MO ? .89 : 0, dt)); busy = true; } else p = goal; }
      if (e < 1) busy = true;
      draw(e); var i = lim(Math.round(p)); paint(i);
      if (i !== api.state.focus && !drag && Math.abs(goal - p) < .4) api.setFocus(i, true);
      if (busy) raf = requestAnimationFrame(tick);
    }
    return {
      html: html, init: init,
      show: function () { open = seen = true; covers(); p = goal = api.state.focus; shown = -1; wide = 0; born = performance.now(); size(); draw(MO ? 0 : 1); paint(p); go(); },
      hide: function () { open = false; drag = null; },
      focus: function (i) { if (open && !(drag && drag.on) && Math.round(goal) !== i) { goal = i; go(); } }
    };
  })();

  /* ── 피처링 스카이라인: 참여곡 커버를 그해 자리에 쌓는다. 높이가 곧 그해 참여곡 수 ── */
  var skyOn;
  function sky() {
    var F = window.FEATURING || [], host = document.getElementById('dg-feat'); if (!F.length || !host) return;
    var A = +F[0].year, B = A, by = {}, el = document.createElement('div'), h = '', sel = '', cur = -1, down = null, born = false;
    F.forEach(function (f, i) { B = Math.max(B, +f.year); (by[f.year] = by[f.year] || []).push(i); });
    for (var y = A; y <= B; y++) {
      var L = by[y] || [];
      h += '<button class="fs-c" type="button" data-y="' + y + '"' + (L.length ? '' : ' disabled') + ' aria-pressed="false" aria-label="' + y + '년 참여곡 ' + L.length + '곡만 보기"><span class="fs-s">' + L.map(function (i, k) { return '<i data-i="' + i + '" style="--k:' + k + ';--x:' + (y - A) + '"></i>'; }).join('') + '</span><small>' + "<u>" + String(y).slice(0, 2) + '</u>' + String(y).slice(2) + '</small></button>';
    }
    el.className = 'fs'; el.id = 'feat-sky';
    el.innerHTML = '<div class="fs-r"><span class="fs-a"></span><div class="fs-x"><p><b></b><span></span></p><p class="fs-b"></p></div></div><div class="fs-g">' + h + '</div><p class="fs-t" aria-hidden="true"></p>';
    host.insertBefore(el, document.getElementById('dg-feat-sort'));
    var g = el.querySelector('.fs-g'), art = el.querySelector('.fs-a'), tb = el.querySelector('.fs-x b'), ts = el.querySelector('.fs-x span'), bt = el.querySelector('.fs-b');
    function E(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
    function show(i) {
      if (i === cur) return; var o = g.querySelector('i.on'); if (o) o.classList.remove('on');
      cur = i; var f = F[i], c = g.querySelector('i[data-i="' + i + '"]'); c.classList.add('on');
      art.innerHTML = bigImg(f, E); tb.textContent = f.title; ts.textContent = f.artist + ' · ' + f.year;
      bt.innerHTML = (f.ly ? '<button type="button" data-feat-ly="' + i + '">가사 보기</button>' : '') + '<a href="' + E(f.url) + '" target="_blank" rel="noopener noreferrer">듣기 ↗</a>' + (sel ? '<button type="button" class="fs-all">전체 ' + F.length + '곡 보기</button>' : '');
    }
    var tp = el.querySelector('.fs-t');
    function tip(c) {              /* 마우스 바로 위에 곡 이름. 고른 뒤에는 큰 제목은 그대로 두고 이 이름만 따라다닌다 */
      tp.classList.toggle('on', !!c); if (!c) return;
      var f = F[+c.dataset.i], r = c.getBoundingClientRect(), o = el.getBoundingClientRect();
      tp.textContent = f.title + ' · ' + f.artist; var w = tp.offsetWidth / 2;
      tp.style.left = Math.max(w, Math.min(o.width - w, r.left + r.width / 2 - o.left)) + 'px'; tp.style.top = r.top - o.top - 8 + 'px';
    }
    function near(x, y) {          /* 손가락 아래 가장 가까운 커버 */
      var c = [].filter.call(g.children, function (b) { return !b.disabled; }).sort(function (a, b) { return d(a) - d(b); })[0];
      function d(b) { var r = b.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - x); }
      var best = null, m = 1e9; [].forEach.call(c.querySelectorAll('i'), function (i) { var r = i.getBoundingClientRect(), q = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); if (q < m) { m = q; best = i; } });
      return best;
    }
    function year(y) {
      sel = y; [].forEach.call(g.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.y === y)); }); el.classList.toggle('has', !!y);
      api.year(y); var k = cur; cur = -1; show(k);
    }
    g.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { var c = e.target.closest('.fs-s i'); tip(c); if (c && !sel) show(+c.dataset.i); } else if (down) { var i = near(e.clientX, e.clientY); if (i) show(+i.dataset.i); } });
    g.addEventListener('pointerleave', function () { tip(null); });
    g.addEventListener('pointerdown', function (e) { down = e.pointerId; var i = near(e.clientX, e.clientY); if (i) show(+i.dataset.i); });
    ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function () { down = null; }); });
    g.addEventListener('click', function (e) {
      if (!e.detail) { var b = e.target.closest('.fs-c'); show(by[b.dataset.y][0]); }
      var y = String(F[cur].year); year(y === sel && !e.detail ? '' : y);
    });
    el.addEventListener('click', function (e) { if (e.target.closest('.fs-all')) year(''); });
    /* 모바일: 막대에서 해를 고르면 그해 커버만 크게. 옆으로 밀어도 넘어간다 */
    var ys = Object.keys(by).sort(), top = Math.max.apply(0, ys.map(function (y) { return by[y].length; })), fm = document.createElement('div'), at = -1, fp = -1;
    fm.className = 'fm'; fm.id = 'feat-year';
    fm.innerHTML = '<div class="fm-n" role="group" aria-label="연도 고르기">' + ys.map(function (y, k) { return '<button type="button" data-k="' + k + '" aria-label="' + y + '년 ' + by[y].length + '곡"><i style="height:' + Math.round(by[y].length / top * 44 + 3) + 'px"></i><span>' + y.slice(2) + '</span></button>'; }).join('') + '</div>' +
      '<div class="fm-h"><p aria-live="polite"><b></b><span></span></p><button type="button" data-s="-1" aria-label="이전 해">←</button><button type="button" data-s="1" aria-label="다음 해">→</button></div><div class="fm-c"></div><div class="fm-w"></div>';
    host.insertBefore(fm, document.getElementById('dg-feat-sort'));
    var fw = fm.querySelector('.fm-w'), fc = fm.querySelector('.fm-c'), fb = fm.querySelectorAll('.fm-n button'), fs = fm.querySelectorAll('.fm-h button');
    function song(i) {
      fp = i; var f = F[i]; [].forEach.call(fw.children, function (b) { b.setAttribute('aria-pressed', String(+b.dataset.i === i)); });
      fc.innerHTML = '<p><b>' + E(f.title) + '</b><span>' + E(f.artist) + '</span></p><p class="fs-b">' + (f.ly ? '<button type="button" data-feat-ly="' + i + '">가사 보기</button>' : '') + '<a href="' + E(f.url) + '" target="_blank" rel="noopener noreferrer">듣기 ↗</a></p>';
    }
    function yr(k, still) {
      k = Math.max(0, Math.min(ys.length - 1, k)); if (k === at) return;
      var L = by[ys[k]], n = L.length, dir = k < at ? -1 : 1; at = k;
      fw.style.setProperty('--n', n < 2 ? 1 : n < 5 ? 2 : n < 10 ? 3 : n < 13 ? 4 : 5); fw.style.setProperty('--d', still ? 0 : dir);
      fw.innerHTML = L.map(function (i, q) { return '<button type="button" data-i="' + i + '" style="--q:' + q + '" aria-label="' + E(F[i].title + ', ' + F[i].artist) + '">' + bigImg(F[i], E) + '</button>'; }).join('');
      fm.querySelector('.fm-h b').textContent = ys[k]; fm.querySelector('.fm-h span').textContent = n + '곡';
      [].forEach.call(fb, function (b, q) { b.setAttribute('aria-pressed', String(q === k)); }); fs[0].disabled = !k; fs[1].disabled = k === ys.length - 1;
      song(L[0]);
    }
    fm.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) yr(+b.dataset.k); else if (b.dataset.s) yr(at + +b.dataset.s); else if (b.dataset.i && !swiped) song(+b.dataset.i);
    });
    var sx = null, sy = 0, swiped = false;
    fw.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; swiped = false; });
    addEventListener('pointerup', function (e) { if (sx === null) return; var d = e.clientX - sx, v = e.clientY - sy; sx = null; if (Math.abs(d) > 44 && Math.abs(d) > Math.abs(v)) { swiped = true; yr(at + (d < 0 ? 1 : -1)); } });
    addEventListener('pointercancel', function () { sx = null; });
    new MutationObserver(function () { if (sel) year(''); else api.year(''); }).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });

    skyOn = function (on) {
      if (on) { at = -1; yr(ys.length - 1, true); }
      if (!on) { if (sel) year(''); el.classList.remove('in'); return; }
      if (!born) { born = true; [].forEach.call(g.querySelectorAll('i'), function (i) { i.style.backgroundImage = 'url("' + F[+i.dataset.i].cover + '")'; }); show(F.length - 1); }
      el.offsetWidth; requestAnimationFrame(function () { el.classList.add('in'); });
    };
  }

  /* ── 가사 창 머리의 커버. 피처링 곡은 커버에서 색도 뽑는다 ── */
  function lyCover(r, sheet) {
    var im = document.getElementById('ly-cov'); if (!im) return; im.hidden = !r.cover; if (!r.cover || im._k === r.cover) return; im._k = r.cover;
    im.onload = function () {
      if (MO) { im.style.animation = 'none'; im.offsetWidth; im.style.animation = ''; }
      if (r.pal) return;
      try {
        var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 12; x.drawImage(im, 0, 0, 12, 12);
        var p = x.getImageData(0, 0, 12, 12).data, s = [0, 0, 0], w = 0;
        for (var i = 0; i < p.length; i += 4) { var q = Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) + 4; s[0] += p[i] * q; s[1] += p[i + 1] * q; s[2] += p[i + 2] * q; w += q; }
        sheet.style.setProperty('--tone', 'rgb(' + s.map(function (v) { return Math.round(v / w); }).join(',') + ')');
      } catch (_) {}
    };
    im.onerror = function () { if (im.getAttribute('src') !== r.cover) im.src = r.cover; };
    im.src = r.id ? big(r) : r.cover;
  }

  window.DGX = {
    has: function (m) { return V.hasOwnProperty(m); },
    html: function () { return Object.keys(V).map(function (k) { return V[k].html(); }).join(''); },
    init: function (a) { api = a; Object.keys(V).forEach(function (k) { V[k].init(); }); sky(); gridFold(); },
    mode: function (m) {
      Object.keys(V).forEach(function (k) { var on = k === m, e = document.getElementById('dg-' + k); if (e.classList.contains('is-on') && !on) V[k].hide(); e.classList.toggle('is-on', on); });
      now = m; if (V[m]) V[m].show(); if (skyOn) skyOn(m === 'feat');
    },
    focus: function (i) { if (V[now]) V[now].focus(i); },
    cover: lyCover
  };
})();
