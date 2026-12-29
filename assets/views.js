/* WAVE(data-mode 는 drift) · CHILDHOOD 보기 · 피처링 스카이라인 · 음반 조명. discography.js 가 정해진 순간마다 불러 쓴다. */
(function () {
  var REL = window.DISCO.releases, N = REL.length, api, now = 'shelf';
  var MO = document.documentElement.classList.contains('mo');
  var V = {};                              /* 보기 방식 이름 → { html, show, hide, focus } */
  var $ = function (s) { return document.querySelector(s); };
  function mod(i) { return ((i % N) + N) % N; }
  function mob() { return document.body.dataset.view === 'mobile'; }

  /* 커버를 작은 그림으로 한 번만 줄여 두고 여러 카드가 나눠 쓴다 */
  var small, ready = [], onCover;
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
          c.toBlob(function (b) { b = URL.createObjectURL(b); css.insertRule('.cv' + i + '{background-image:url(' + b + ')}'); ready[i] = 1; if (onCover) onCover(); ok(); }, 'image/jpeg', .92);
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

  /* ── WAVE: 앞에서 뒤로 비스듬히 줄지어 선 음반. 고른 음반이 줄에서 옆으로 빠져나온다 ── */
  V.drift = (function () {
    var el, box, it, cap, year, open = false, seen = false, s, d, p = 0, goal = 0, v = 0, born = 0, drag, raf = 0, last = 0, shown = -1, wide = 0, clock = 0, tail = 0, drop = 9, ink, pic, odd = 0;
    var SX = .5, SY = .407;                          /* 한 칸 뒤로 갈 때 화면에서 오른쪽·위로 가는 비율 */
    function html() {
      return '<div class="dg-view dr" id="dg-drift"><canvas class="dr-bg" aria-hidden="true"></canvas><p class="dr-t"><b></b><span></span></p><div class="dr-in"><div class="dr-w">' + REL.map(function (r, i) { return '<i class="dr-c cv' + i + '" data-k="' + i + '"></i>'; }).join('') + '</div></div><div class="rg-y" aria-hidden="true">' + '<b></b>'.repeat(4) + '</div></div>';
    }
    function init() {
      el = $('#dg-drift'); box = el.querySelector('.dr-in'); it = [].slice.call(el.querySelectorAll('.dr-c')); cap = el.querySelector('.dr-t'); ink = el.querySelector('.dr-bg'); ink.width = GW; ink.height = GH; ink = ink.getContext('2d'); pic = ink.createImageData(GW, GH); year = el.querySelectorAll('.rg-y b');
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
    /* 배경: 잔잔한 물 위로 스치는 빛. 작은 그림에 그려 크게 펴므로 가볍다. 고른 음반 자리에서 물결이 한 번 퍼진다 */
    var GW = 120, GH = 96;
    function water() {
      var day = document.body.dataset.theme === 'light', m = mob(), q = pic.data, t = clock * .55, k = 0, asp = wide / (m ? 480 : 620) * (m ? 2.6 : 1), ring = drop * 1.5, amp = MO ? Math.max(0, 1 - drop / 1.8) : 0, x, y;
      for (y = 0; y < GH; y++) {
        var v = y / (GH - 1), z = 1 / (.42 + v * .9), fade = .5 - .5 * Math.cos(v * 2 * Math.PI); if (m) fade = 1 - Math.pow(1 - fade, 2.4);
        for (x = 0; x < GW; x++, k += 4) {
          var u = (x / (GW - 1) - .5) * asp, X = u * z, Y = z * (m ? 19 : 13);
          var bend = 1.5 * Math.sin(X * 1.25 + Y * .22 + t * .7) + .8 * Math.sin(X * 2.6 - Y * .31 - t * .5);
          var w = Math.sin(Y * 1.15 + bend + t * 1.4) + .45 * Math.sin(Y * 2.1 - bend * 1.4 + X * 1.7 - t);
          if (amp) { var r = Math.sqrt(u * u + (v - .55) * (v - .55) * 5); w += amp * 1.5 * Math.exp(-(r - ring) * (r - ring) * 26); }
          var c = Math.max(0, .5 + w * (m ? .42 : .36)); c = (m ? c * c * c : c * c) * (.45 + .55 * Math.sin(X * .9 - t * .35 + Y * .12) * Math.sin(X * .9 - t * .35 + Y * .12));
          q[k] = day ? 44 : 206; q[k + 1] = day ? 50 : 212; q[k + 2] = day ? 62 : 224;
          q[k + 3] = Math.min(1, c) * fade * (m ? (day ? 128 : 205) : day ? 58 : 84);
        }
      }
      ink.putImageData(pic, 0, 0);
    }
    new MutationObserver(function () { if (open) water(); }).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
    function size() {
      var W = api.stage.clientWidth, m = mob(); if (!W || W === wide) return; wide = W;
      s = m ? W * .4 : 270; d = s * (m ? .5 : .56); el.style.setProperty('--s', s + 'px');
      api.stage.style.setProperty('--rh', (m ? 480 : 620) + 'px'); draw(1);
    }
    function ease(x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 4); }
    /* 줄은 늘 잔잔하게 물결친다. 넘길 때는 멀리 있는 음반일수록 조금 늦게 따라오고, 고르면 그 자리에서 물결이 한 번 퍼진다 */
    function draw(e) {
      var w = MO ? Math.max(-2.2, Math.min(2.2, p - tail)) : 0, ring = drop * 9, amp = MO ? Math.max(0, 1 - drop / 1.3) : 0;
      it.forEach(function (c, i) {
        var far = Math.abs(i - p), k = i - p + w * far / (far + 3), m = mob(), a = Math.abs(k), hide = a > 11;
        if (c._h !== hide) { c._h = hide; c.style.visibility = hide ? 'hidden' : ''; } if (hide) return;
        var out = Math.max(0, 1 - a), sp = Math.max(-1, Math.min(1, k)) * .35; out = out * out * (3 - 2 * out);
        var wave = MO ? Math.sin(clock * 1.1 - i * .5) * .022 - amp * amp * .07 * Math.exp(-Math.pow((a - ring) / 1.3, 2)) : 0;
        c.style.transform = 'translate3d(' + (out * s * (m ? .5 : .8) * e).toFixed(1) + 'px,' + ((wave * (1 - out * .55) - out * .06) * s).toFixed(1) + 'px,' + ((m ? out * .5 - (k < 0 ? Math.max(k, -1) * .3 : 0) : 0) * d * e - (k + sp) * d * (.12 + .88 * e)).toFixed(1) + 'px)' + (MO ? ' rotateZ(' + (Math.sin(clock * .8 - i * .5) * .5 + w * .7).toFixed(2) + 'deg)' : '');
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
      tail += (p - tail) * (1 - Math.pow(.93, dt)); clock += dt / 60; drop += dt / 60;
      if (MO) busy = true;
      var i = lim(Math.round(p)); if (i !== shown && !(drag && drag.on)) drop = 0; draw(e); if (MO && (odd = !odd)) water(); paint(i);
      if (i !== api.state.focus && !drag && Math.abs(goal - p) < .4) api.setFocus(i, true);
      if (busy) raf = requestAnimationFrame(tick);
    }
    return {
      html: html, init: init,
      show: function () { open = seen = true; covers(); p = goal = tail = api.state.focus; shown = -1; wide = 0; born = performance.now(); size(); draw(MO ? 0 : 1); water(); paint(p); go(); },
      hide: function () { open = false; drag = null; },
      focus: function (i) { if (open && !(drag && drag.on) && Math.round(goal) !== i) { goal = i; go(); } }
    };
  })();

  /* ── CHILDHOOD: '유년' 라이브 영상의 배경. 흰 벽에 음반이 흐릿하게 떠다니고, 고른 음반만 또렷해진다 ── */
  V.childhood = (function () {
    var el, box, it, cap, open = false, seen = false, W = 0, H = 0, S = 0, raf = 0, last = 0, clock = 0, cur = -1, drag, push = 0, pan = 0, soft = false;
    function rnd(n) { n = Math.sin(n * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); }
    /* 세 줄로 같은 간격. 모두 같은 속도로 흘러 간격이 그대로 유지되고, 크기와 흐림만 조금씩 달라 깊이가 생긴다 */
    var ROW = 3, COL = Math.ceil(N / ROW), PY = .29;
    var A = REL.map(function (r, i) {
      var t = [0, 1, 0, 1, 0][(i * 2 + (i / ROW | 0)) % 5], a = rnd(i + 1), row = i % ROW;
      return { t: t, s: (t ? .4 : .34) + a * .02, x: ((i / ROW | 0) + (row === 1 ? .5 : 0)) / COL, y: .12 + row * PY, w: .3 + a * .2, r: (a - .5) * 4, f: 0, px: t ? 34 : 17 };
    });
    function html() {
      return '<div class="dg-view ch" id="dg-childhood"><div class="ch-f">' + REL.map(function (r, i) { return '<i class="ch-c t' + A[i].t + '" data-k="' + i + '"><u class="cv' + i + '"></u></i>'; }).join('') +
        '<p class="ch-t"><b></b><span></span></p></div></div>';
    }
    /* 초점이 나간 커버: 아주 작게 그렸다가 두 번에 걸쳐 늘린다. 멀리 있는 것은 붉고 푸른 번짐을 얹는다 */
    function blur() {
      if (soft) return; soft = true;
      REL.forEach(function (r, i) {
        var im = new Image();
        im.onload = function () {
          var n = A[i].px, m = Math.round(n * .3), z = n + 2 * m, a = document.createElement('canvas'), b = document.createElement('canvas'), o = document.createElement('canvas'), g = a.getContext('2d'), k;
          a.width = a.height = z; b.width = b.height = z * 3; o.width = o.height = z * 9;
          g.imageSmoothingQuality = 'high';
          if (!A[i].t) { g.fillStyle = 'rgba(255,96,60,.5)'; g.fillRect(m - 1, m - .5, n, n); g.fillStyle = 'rgba(36,104,255,.55)'; g.fillRect(m + 1, m + .5, n, n); g.globalAlpha = .82; }
          g.drawImage(im, m, m, n, n);
          k = b.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(a, 0, 0, z * 3, z * 3);
          k = o.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(b, 0, 0, z * 9, z * 9);
          o.style.cssText = 'left:' + (-m / n * 100) + '%;top:' + (-m / n * 100) + '%;width:' + (z / n * 100) + '%;height:' + (z / n * 100) + '%'; it[i].appendChild(o); it[i].classList.add('ok');
        };
        im.src = r.cover;
      });
    }
    function init() {
      el = $('#dg-childhood'); box = el.firstChild; it = [].slice.call(el.querySelectorAll('.ch-c')); cap = el.querySelector('.ch-t');
      el.addEventListener('pointerdown', function (e) { if (e.button) return; drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, id: e.pointerId, c: e.target.closest('.ch-c') }; push = 0; });
      addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.on) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return; drag.on = true; el.classList.add('is-drag'); }
        push = (e.clientX - drag.x) / W; pan += push; drag.x = e.clientX; go();
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var g = drag; drag = null; el.classList.remove('is-drag');
        if (!g.on && e.type === 'pointerup' && g.c) { var k = +g.c.dataset.k; if (k === cur) api.tracks(!api.state.open); else api.setFocus(k, true), pick(k); }
        go();
      }
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
      new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) go(); }).observe(el);
      new ResizeObserver(function () { if (open) size(); }).observe(api.stage);
      document.addEventListener('visibilitychange', go);
    }
    function size() {
      var m = mob(); api.stage.style.setProperty('--rh', (m ? 500 : 620) + 'px');
      W = box.clientWidth; H = box.clientHeight; if (!W) return;
      S = m ? Math.min(200, W * .54) : 290; el.style.setProperty('--s', S + 'px'); draw();
    }
    function pick(i) {
      if (i === cur) return; cur = i; var r = REL[i];
      it.forEach(function (c, k) { c.classList.toggle('is-cur', k === i); });
      cap.firstChild.textContent = r.title; cap.lastChild.textContent = r.artist + ' · ' + r.year;
      if (MO) { cap.style.animation = 'none'; cap.offsetWidth; cap.style.animation = ''; }
      go();
    }
    function draw() {
      if (!W) return;
      it.forEach(function (c, i) {
        var a = A[i], f = a.f, wide = Math.max(COL * H * PY, W + S), u = (a.x + (clock * 9 + pan * W) / wide) % 1;
        if (u < 0) u += 1;
        var x = u * wide - (wide - W) / 2, y = a.y * H + Math.sin(clock * a.w + i) * 4, z = a.s * (mob() ? 1.22 : 1), r = a.r + Math.sin(clock * a.w * .7 + i * 2);
        var off = !f && (x < -S * .4 || x > W + S * .4);
        if (c._o !== off) { c._o = off; c.style.visibility = off ? 'hidden' : ''; } if (off) return;
        x += (W / 2 - x) * f; y += (H * .41 - y) * f; z += (1 - z) * f; r *= 1 - f;
        c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + r.toFixed(2) + 'deg) scale(' + z.toFixed(4) + ')';
        var q = ready[i] ? f : 0;                     /* 선명한 그림이 준비될 때까지는 흐린 그림을 둔다 */
        if (c._f !== q) { c._f = q; c.style.setProperty('--f', q.toFixed(3)); }
      });
    }
    function go() { if (!raf && open && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }
    function tick(t) {
      raf = 0; if (!open || !seen || document.hidden) return;
      var dt = last ? Math.min(.05, (t - last) / 1000) : .016, busy = MO; last = t; if (MO) clock += dt;
      A.forEach(function (a, i) { var g = i === cur ? 1 : 0; if (a.f !== g) { a.f += (g - a.f) * (MO ? 1 - Math.exp(-dt * 9) : 1); if (Math.abs(g - a.f) < .002) a.f = g; busy = true; } });
      if (!drag && Math.abs(push) > .0002) { pan += push; push *= Math.pow(.05, dt); busy = true; }
      draw(); if (busy) raf = requestAnimationFrame(tick);
    }
    return {
      html: html, init: init,
      show: function () { open = seen = true; covers(); onCover = function () { if (open) { draw(); go(); } }; blur(); cur = -1; size(); pick(api.state.focus); go(); },
      hide: function () { open = false; drag = null; },
      focus: function (i) { if (open) pick(i); }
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
