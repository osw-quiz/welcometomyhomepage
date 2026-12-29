/* 다듬기: 검색할 때만 결과 수를 보이고, 운영자 단추는 바닥글의 osw 로 연다 */
(function () {
  var res = document.getElementById('result'), q = document.getElementById('q');
  function show() { res.classList.toggle('is-q', !!q.value.trim()); }
  if (res && q) { q.addEventListener('input', show); document.addEventListener('click', function () { setTimeout(show); }); show(); }
  var osw = document.getElementById('f-op'), op = document.getElementById('op-toggle');
  if (osw && op) osw.onclick = function () { op.click(); };
})();

/* 인용문 장면. 움직임 줄이기 설정이면 처음부터 제자리에 있다 */
(function () {
  if (!document.documentElement.classList.contains('mo')) return;
  var sec = document.getElementById('timeline'), q = sec && sec.querySelector('.q-tx'); if (!q) return;
  var wrap = sec.querySelector('.wrap'), L, dx, dy, k, bw, bh, cur = null, mid, last = 0, raf = 0, w = 0, h = 0;
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); }
  function size() {
    /* 휴대폰 주소창이 접히며 높이만 조금 바뀔 때는 다시 재지 않는다 */
    if (innerWidth === w && Math.abs(innerHeight - h) < 130) return; lay();
  }
  function lay() {
    w = innerWidth; h = innerHeight; L = Math.round(h * 1.25);
    sec.classList.add('q-run'); sec.style.setProperty('--qs', L + 'px'); sec.style.setProperty('--ql', L + Math.round(h * .5) + 'px');   /* 뒤의 .5 화면만큼은 다 나타난 채로 머문다 */ q.style.transform = '';
    var bar = document.querySelector('.bar').offsetHeight, r = q.getBoundingClientRect(), box = wrap.getBoundingClientRect(), W = document.documentElement.clientWidth, mob = document.body.dataset.view === 'mobile';
    k = Math.min(W * (mob ? .88 : .86) / r.width, 2.1);
    bw = r.width; bh = r.height; dx = (W - r.width * k) / 2 - r.left; dy = bar + (h - bar * (mob ? 2 : 1) - r.height * k) / 2 - (r.top - box.top) - (mob ? 30 : 0); draw();
  }
  /* 스크롤 위치를 바로 쓰지 않고 뒤따라가게 해서, 휠 한 칸마다 끊기지 않고 미끄러지듯 움직인다 */
  function draw(now) {
    raf = 0; var s = Math.max(-.6, Math.min(1.5, -sec.getBoundingClientRect().top / L)), dt = Math.min(50, now - last || 16); last = now;
    if (cur === null || !now || s <= -.6 || s >= 1.5) { cur = mid = s; } else { var f = 1 - Math.exp(-dt / 85); mid += (s - mid) * f; cur += (mid - cur) * f; }
    if (Math.abs(s - cur) + Math.abs(s - mid) < .0006) { cur = mid = s; last = 0; } else raf = requestAnimationFrame(draw);
    var m = 1 - ease((cur - .2) / .62), o = Math.max(0, Math.min(1, (cur + .3) / .42)); o = o * o * (3 - 2 * o);
    var z = (1 + (k - 1) * m) * (.95 + .05 * o), r = 1 + (k - 1) * m - z;
    q.style.opacity = o.toFixed(3);
    q.style.transform = m > 0 || o < 1 ? 'translate3d(' + (dx * m + bw * r / 2).toFixed(2) + 'px,' + (dy * m + bh * r / 2).toFixed(2) + 'px,0) scale(' + z.toFixed(4) + ')' : '';
    sec.classList.toggle('q-wait', cur < .81);
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
  /* 펼치거나 접을 때 브라우저가 아래 구역을 기준으로 화면을 밀어 내리지 않게 한다 */
  var hold; sec.addEventListener('click', function () {
    document.documentElement.style.overflowAnchor = 'none'; clearTimeout(hold);
    hold = setTimeout(function () { document.documentElement.style.overflowAnchor = ''; }, 1200);
  }, true);
  addEventListener('resize', size); lay();
  new MutationObserver(function () { setTimeout(lay); }).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  if (document.fonts) document.fonts.ready.then(lay);
})();

/* DISCOGRAPHY 장면: 스크롤을 부드럽게 뒤따라가며 크기가 줄어든다 */
(function () {
  if (!document.documentElement.classList.contains('mo')) return;
  var sec = document.getElementById('discography'), head = sec && sec.querySelector('.sec-head'), box = head && head.querySelector('.sec-title'), t = box && box.querySelector('.t-en'); if (!t) return;
  var hold = document.createElement('div'); hold.className = 'z-box'; box.parentNode.insertBefore(hold, box); hold.appendChild(box);
  var T, stick, big, cur = null, mid, last = 0, raf = 0, w = 0, h = 0;
  function lay() {
    w = innerWidth; h = innerHeight; var mob = document.body.dataset.view === 'mobile', bar = document.querySelector('.bar').offsetHeight, H = box.offsetHeight;
    T = Math.round(h * .85); big = mob ? 3.1 : 2.5; stick = Math.round(bar + (h - bar * (mob ? 2 : 1) - H) / 2);
    sec.classList.add('z-run'); sec.style.setProperty('--zt', T + 'px'); sec.style.setProperty('--zr', T + H + 'px'); sec.style.setProperty('--zs', stick + 'px'); draw();
  }
  function soft(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); }
  function draw(now) {
    raf = 0; var s = Math.max(-.8, Math.min(1.3, (stick - hold.getBoundingClientRect().top) / T)), dt = Math.min(50, now - last || 16); last = now;
    if (cur === null || !now || s <= -.8 || s >= 1.3) { cur = mid = s; } else { var f = 1 - Math.exp(-dt / 85); mid += (s - mid) * f; cur += (mid - cur) * f; }
    if (Math.abs(s - cur) + Math.abs(s - mid) < .0006) { cur = mid = s; last = 0; } else raf = requestAnimationFrame(draw);
    var m = 1 - soft((cur + .1) / 1.06);
    t.style.opacity = soft((cur + .42) / .5).toFixed(3);
    t.style.transform = m > 0 ? 'scale(' + Math.pow(big, m).toFixed(4) + ')' : '';
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
  addEventListener('resize', function () { if (innerWidth !== w || Math.abs(innerHeight - h) >= 130) lay(); }); lay();
  new MutationObserver(function () { setTimeout(lay); }).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  if (document.fonts) document.fonts.ready.then(lay);
})();
