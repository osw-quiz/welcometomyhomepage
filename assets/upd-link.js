/* 맨 위 줄의 업데이트 링크: 가장 최근 날짜를 적고, 아직 안 본 업데이트가 있으면 점을 켠다 */
(function () {
  var a = document.getElementById('upd-link'), u = (window.UPDATES || [])[0]; if (!a || !u) return;
  document.getElementById('upd-d').textContent = u.d.split(' ').pop();
  var f = document.getElementById('f-upd'); if (f) f.textContent = '2026.' + u.d.split(' ').pop();
  try {
    var seen = localStorage.getItem('upd_seen');
    /* 처음 온 사람은 지금부터 센다. 예전에 온 적이 있으면(ja_dg_mode) 점을 켠다 */
    if (!seen && !localStorage.getItem('ja_dg_mode')) { localStorage.setItem('upd_seen', u.id); return; }
    if (seen !== u.id) { a.classList.add('is-new'); a.setAttribute('aria-label', '업데이트 ' + u.d + ', 새 소식 있음'); }
  } catch (e) {}
})();
