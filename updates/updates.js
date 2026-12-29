{
const U = window.UPDATES, C = window.COUNTS, $ = i => document.getElementById(i), src = (k, m) => `shots/${k}-${m}.webp`;
const wide = matchMedia('(min-width:901px)');
let order = U.slice(), on = -1, shot = 0, seen = null;
try { seen = localStorage.getItem('upd_seen'); localStorage.setItem('upd_seen', U[0].id); } catch (e) {}
const fresh = seen ? U.findIndex(u => u.id === seen) : -1;   /* 지난 방문 뒤에 생긴 기록 수 */

/* 첫날 ↔ 지금 */
$('cmp-r').addEventListener('input', e => $('cmp').style.setProperty('--x', e.target.value + '%'));
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) $('cmp').classList.add('play');

function chart(w, h) {
  const t = 70, b = 28, X = d => (d - C[0][0]) / (15 - C[0][0]) * (w - 2), Y = v => t + (1 - v / 800) * (h - t - b);
  const d = C.map(([x, v], i) => (i ? `H${X(x).toFixed(1)}V` : `M0 `) + Y(v).toFixed(1)).join('') + `H${w - 2}`;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="기록 수가 94건에서 767건으로 늘어난 그래프"><line x1="0" x2="${w}" y1="${h - b}" y2="${h - b}"/><path d="${d}"/>` +
    `<text x="${X(C[2][0]) + 14}" y="${Y(94) + 5}">94건</text><text class="big" x="${w}" y="${t - 22}" text-anchor="end">767건</text><text x="0" y="${h - 6}">12.14</text><text x="${w}" y="${h - 6}" text-anchor="end">12.29</text></svg>`;
}

/* 왼쪽 화면 */
$('view').innerHTML = '<div class="scr"><button class="pc" type="button" tabindex="-1"></button><button class="ph" type="button" tabindex="-1"></button><div class="chart"></div></div><div class="tabs"></div>';
const scr = document.querySelector('.scr'), pc = scr.children[0], ph = scr.children[1], ch = scr.children[2], tabs = document.querySelector('.tabs');
function put(box, url, up) {
  const im = new Image(); im.alt = ''; box._w = url; im.src = url;
  (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => {
    if (box._w !== url) return;
    im.className = 'wipe' + (up ? ' up' : ''); box.append(im);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { while (im.previousSibling) im.previousSibling.remove(); }, 800);
  });
}
function paint(up) {
  const u = order[on]; scr.classList.toggle('is-c', !!u.chart);
  tabs.innerHTML = u.s && u.s.length > 1 ? u.s.map((s, i) => `<button type="button" tabindex="-1" aria-pressed="${i === shot}">${s[1]}</button>`).join('') : '';
  if (u.chart) { pc._w = ph._w = ''; ch.innerHTML = chart(scr.clientWidth, scr.clientHeight); return; }
  put(pc, src(u.s[shot][0], 'pc'), up); put(ph, src(u.s[shot][0], 'm'), up);
}
tabs.onclick = e => { const i = [...tabs.children].indexOf(e.target); if (i >= 0 && i !== shot) { const up = i > shot; shot = i; paint(up); } };
function pick(i) {
  if (i === on) return; const up = i > on; on = i; shot = 0;
  [...$('list').children].forEach((li, k) => li.classList.toggle('on', k === i));
  if (wide.matches) { paint(up); const n = order[i + (up ? 1 : -1)]; if (n && n.s) for (const m of ['pc', 'm']) new Image().src = src(n.s[0][0], m); }
}

function draw() {
  on = -1;
  $('list').innerHTML = order.map((u, i) => `<li data-i="${i}"><div class="meta"><b>${u.d}</b><span>${u.id}</span>${fresh > 0 && U.indexOf(u) < fresh ? '<span class="new">새 소식</span>' : ''}<span>기록 ${u.n}건</span></div><h3><button type="button">${u.t}</button></h3>${u.p.map(p => `<p>${p}</p>`).join('')}` +
    (u.chart ? '<div class="strip"></div><div class="chart m"></div>' : `<div class="strip">${u.s.map((s, k) => `<button type="button" data-z="${k}m"><img src="${src(s[0], 'm')}" width="640" height="1385" loading="lazy" alt="${s[1]}, 휴대폰 화면">${s[1]}</button>`).join('')}${u.s.map((s, k) => `<button type="button" class="wide" data-z="${k}pc"><img src="${src(s[0], 'pc')}" width="1800" height="1125" loading="lazy" alt="${s[1]}, PC 화면">${s[1]}, PC</button>`).join('')}</div>`) + '</li>').join('');
  fit(); onScroll();
}
function fit() {
  const m = document.querySelector('.chart.m'); if (m) { m.style.display = wide.matches ? 'none' : ''; if (!wide.matches) m.innerHTML = chart(m.clientWidth, 240); }
  if (wide.matches && on >= 0) paint();
}
let tick = 0;
function onScroll() {
  tick = 0; const L = [...$('list').children], y = innerHeight * .42; let k = 0;
  L.forEach((li, i) => { if (li.getBoundingClientRect().top < y) k = i; }); pick(k);
}
addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(onScroll); }, { passive: true });
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; fit(); } });

/* 크게 보기 */
let Z = [], z = 0;
const still = matchMedia('(prefers-reduced-motion:reduce)');
function show(u, key) {
  Z = []; for (const m of wide.matches ? ['pc', 'm'] : ['m', 'pc']) u.s.forEach((s, k) => Z.push([src(s[0], m), `${u.d} ${s[1]}${m === 'pc' ? ', PC' : ', 휴대폰'}`, k + m]));
  z = Math.max(0, Z.findIndex(x => x[2] === key)); step(0); $('zoom').showModal();
}
function step(d) { z = (z + d + Z.length) % Z.length; $('z-i').src = Z[z][0]; $('z-i').alt = Z[z][1]; $('z-t').textContent = Z[z][1]; }
$('z-p').onclick = () => step(-1); $('z-n').onclick = () => step(1); $('z-x').onclick = () => $('zoom').close();
$('zoom').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
$('zoom').addEventListener('click', e => { if (e.target === $('zoom') || e.target === $('z-i')) $('zoom').close(); });
pc.onclick = () => show(order[on], shot + 'pc'); ph.onclick = () => show(order[on], shot + 'm');
$('list').onclick = e => {
  const li = e.target.closest('li'), b = e.target.closest('[data-z]'); if (!li) return;
  if (b) return show(order[li.dataset.i], b.dataset.z);
  if (wide.matches) scrollTo({ top: li.getBoundingClientRect().top + scrollY - innerHeight * .3, behavior: still.matches ? 'auto' : 'smooth' });
};

function sort(old) {
  order = U.slice(); if (old) order.reverse();
  $('s-new').setAttribute('aria-pressed', !old); $('s-old').setAttribute('aria-pressed', old); draw();
}
$('s-new').onclick = () => sort(false); $('s-old').onclick = () => sort(true);
draw();
}
