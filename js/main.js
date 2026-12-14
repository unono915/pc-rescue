/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 화면 전환, 진행 기록, 지도·구역 화면 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const { ROADS, ZONES, MISSIONS } = window.DATA;
  const KEY = 'pcRescue.v1';

  /* ---------- 기록 ---------- */
  let save = { stars: {} };
  try { save = JSON.parse(localStorage.getItem(KEY)) || save; } catch (e) { /* 새로 시작 */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장 불가 */ } }
  const starsOf = (id) => save.stars[id] || 0;
  const zoneStars = (z) => (MISSIONS[z] || []).reduce((a, m) => a + starsOf(m.id), 0);
  const zoneMax = (z) => (MISSIONS[z] || []).length * 3;
  const totalStars = () => ZONES.reduce((a, z) => a + zoneStars(z.id), 0);
  const totalMax = () => ZONES.reduce((a, z) => a + zoneMax(z.id), 0);
  // 열린 구역의 별 전체에 대한 비율로 등급을 매긴다 (구역이 늘어도 그대로)
  function rank() {
    const r = totalStars() / Math.max(1, totalMax());
    if (r >= 0.85) return '👑 구조대장';
    if (r >= 0.55) return '🏅 베테랑 대원';
    if (r >= 0.25) return '🎖️ 정식 대원';
    return '🔰 견습 대원';
  }
  const unlocked = (zoneId, i) => i === 0 || starsOf(MISSIONS[zoneId][i - 1].id) > 0;

  /* ---------- 화면 전환 ---------- */
  function show(id) {
    document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id));
    if (id !== 'scr-mission') window.MISSION.stop();
  }
  /* 높이 800을 기준으로 맞추고, 화면이 더 넓으면 무대 폭을 늘려 양옆 여백 없이 채운다.
   * --dx: 늘어난 폭, --dxh: 그 절반, --gl: 왼쪽 카드가 넓어지는 만큼(최대 150), --sh: 출동 화면 그림이 오른쪽으로 옮겨 가는 만큼 */
  window.STAGE = { sc: 1, W: 1280, dx: 0, sh: 0 };
  function fit() {
    const iw = window.innerWidth, ih = window.innerHeight;
    const sc = Math.min(iw / 1280, ih / 800);
    const W = Math.max(1280, Math.floor(iw / sc)), dx = W - 1280, gl = Math.min(dx, 150), sh = gl + (dx - gl) / 2;
    const st = $('#stage');
    st.style.width = W + 'px';
    st.style.transform = `scale(${sc})`;
    [['--dx', dx], ['--dxh', dx / 2], ['--gl', gl], ['--sh', sh]].forEach(([k, v]) => st.style.setProperty(k, v + 'px'));
    Object.assign(window.STAGE, { sc, W, dx, sh });
  }
  window.addEventListener('resize', fit); fit();

  function syncSound() { document.querySelectorAll('[data-sound]').forEach(b => { b.textContent = window.SND.on ? '🔊' : '🔇'; }); }
  document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => { window.SND.toggle(); syncSound(); }));
  syncSound();

  /* ---------- 타이틀 ---------- */
  function goTitle() {
    show('scr-title');
    window.SCREENS.drawTitle($('#svg-title'));
    $('#title-rank').textContent = totalStars() > 0 ? `${rank()} · ⭐ ${totalStars()}` : '';
    $('#title-rank').style.display = totalStars() > 0 ? 'inline-flex' : 'none';
  }
  $('#btn-start').addEventListener('click', () => { window.SND.play('click'); goMap(); });
  $('#btn-train').addEventListener('click', () => { window.SND.play('click'); goZone('train'); });

  const isTrain = (m) => !!m.drill && !m.desk;
  const kindOf = (m) => isTrain(m) ? '훈련' : m.practice ? '과제' : m.steps ? '사건' : '출동';
  const coached = (m) => isTrain(m) || !!m.practice; // 그만두면 '수리 기사님'이 아니라 '쉬어 가기'
  const bestOf = (id) => (save.best && save.best[id]) || 0; // 시간 도전 최고 기록(초)
  /* 종합 출동(복합 사건)은 다른 구역에서 출동을 RUSH_NEED 개 이상 해결하면 열린다 */
  const RUSH_ZONES = ['power', 'connect', 'window', 'keys', 'net'];
  const RUSH_NEED = 5;
  const solvedOutside = () => RUSH_ZONES.reduce((a, z) => a + (MISSIONS[z] || []).filter(m => starsOf(m.id) > 0).length, 0);
  const rushOpen = () => solvedOutside() >= RUSH_NEED;
  /* 구역이 어느 길에 있는지: '🔧 하드웨어 길 · 2/3' */
  function roadTag(z) {
    const r = ROADS[z.road];
    if (!r) return z.road === 'base' ? '<div class="road-tag base">🚩 출발점 · 모든 길의 기초</div>' : '<div class="road-tag end">🏁 두 길이 만나는 곳</div>';
    const on = ZONES.filter(x => x.road === z.road);
    return `<div class="road-tag ${z.road}">${r.icon} ${r.name} · ${on.indexOf(z) + 1}/${on.length}</div>`;
  }
  /* ---------- 지도 ---------- */
  let selected = 'train';
  function goMap() {
    show('scr-map');
    $('#map-rank').textContent = rank();
    $('#map-stars').textContent = `⭐ ${totalStars()} / ${totalMax()}`;
    drawMap();
  }
  function drawMap() {
    const { labels, signs } = window.SCREENS.drawMap($('#svg-map'), ZONES, save, selected, pickZone);
    const box = $('#map-labels'); box.innerHTML = '';
    signs.forEach(({ road, pos }) => {
      const r = ROADS[road], d = document.createElement('div');
      d.className = 'road-sign ' + road;
      d.style.left = pos[0] + 'px'; d.style.top = pos[1] + 'px';
      d.innerHTML = r ? `${r.icon} ${r.name}<small>${r.sub}</small>` : '🚩 출발! 위로 올라가요';
      box.appendChild(d);
    });
    labels.forEach(({ z, pos }) => {
      const d = document.createElement('div');
      d.className = 'lbl road-' + z.road + (z.ready ? '' : ' lock') + (z.id === selected ? ' sel' : '');
      d.style.left = pos[0] + 'px'; d.style.top = pos[1] + 'px';
      const st = z.ready && (z.id !== 'rush' || rushOpen()) ? `⭐ ${zoneStars(z.id)}/${zoneMax(z.id)}` : '🔒';
      d.innerHTML = `${z.icon} ${z.name} <span style="font-size:14px">${st}</span><small>${z.sub}</small>`;
      d.addEventListener('click', () => pickZone(z.id));
      box.appendChild(d);
    });
    const z = ZONES.find(x => x.id === selected);
    const card = $('#zone-card');
    if (z.id === 'rush' && !rushOpen()) {
      card.innerHTML = `${roadTag(z)}<div class="title h">${z.icon} ${z.name}</div><p>${z.desc}</p>
        <div class="foot"><span style="font-size:18px">🔒 <span class="muted">다른 구역 출동 해결 ${solvedOutside()}/${RUSH_NEED}</span></span>
        <button class="btn coral small" id="zone-go">살펴보기</button></div>`;
      $('#zone-go').addEventListener('click', () => { window.SND.play('click'); goZone('rush'); });
    } else if (z.ready) {
      const n = MISSIONS[z.id].length, cleared = MISSIONS[z.id].filter(m => starsOf(m.id) > 0).length;
      card.innerHTML = `${roadTag(z)}<div class="title h">${z.icon} ${z.name}</div><p>${z.desc}</p>
        <div class="foot"><span style="font-size:18px">⭐ ${zoneStars(z.id)} / ${zoneMax(z.id)} <span class="muted">${kindOf(MISSIONS[z.id][0])} ${cleared}/${n}</span></span>
        <button class="btn coral small" id="zone-go">들어가기</button></div>`;
      $('#zone-go').addEventListener('click', () => { window.SND.play('click'); goZone(z.id); });
    } else {
      card.innerHTML = `${roadTag(z)}<div class="title h">${z.icon} ${z.name}</div><p>${z.sub} — 다음 업데이트에서 열려요.<br>지금은 ${ZONES.filter(x => x.ready).map(x => x.icon + ' ' + x.name).join(', ')}에 갈 수 있어요.</p>`;
    }
  }
  function pickZone(id) {
    if (selected === id) { const z = ZONES.find(x => x.id === id); if (z.ready) { goZone(id); return; } }
    selected = id; window.SND.play('click'); drawMap();
  }
  $('#btn-reset').addEventListener('click', () => {
    if (!window.confirm('이 브라우저에 저장된 별과 기록을 모두 지울까요?')) return;
    save = { stars: {} }; persist(); goMap(); window.MISSION.toast('기록을 지웠어요.');
  });

  /* ---------- 구역 ---------- */
  let curZone = 'power';
  function goZone(id) {
    curZone = id;
    show('scr-zone');
    window.SCREENS.drawZoneBg($('#svg-zone'));
    const z = ZONES.find(x => x.id === id);
    $('#zone-head').innerHTML = `${roadTag(z)}<h2 class="title">${z.icon} ${z.name}</h2><p>${z.desc}</p>`;
    $('#zone-stars').textContent = `⭐ ${zoneStars(id)} / ${zoneMax(id)}`;
    const grid = $('#mission-grid'); grid.innerHTML = '';
    if (id === 'rush' && !rushOpen()) {
      const c = document.createElement('div'); c.className = 'card rush-lobby';
      c.innerHTML = `<div class="rush-best">🔒 아직 닫혀 있어요<br><small>전원실·연결실·창·파일실·단축키 도장·인터넷 상황실에서 출동을 <b>${RUSH_NEED}개</b> 이상 해결하면 열려요.<br>지금 <b>${solvedOutside()}/${RUSH_NEED}</b></small></div>`;
      grid.appendChild(c); return;
    }
    MISSIONS[id].forEach((m, i) => {
      const open = unlocked(id, i);
      const b = document.createElement('button');
      b.className = 'mcard' + (open ? '' : ' lock');
      const s = starsOf(m.id);
      b.innerHTML = `<div class="num">${kindOf(m)} ${i + 1}${m.skill ? ' · ' + m.skill : ''}</div><div class="face" style="background:${m.faceBg}">${open ? m.face : '🔒'}</div>
        <div class="who">${m.student}</div><div class="say">${open ? '“' + m.call.split('\n')[0] + '”' : `앞 ${kindOf(m)}을 해결하면 열려요`}</div>
        <div class="st">${'⭐'.repeat(s)}${'☆'.repeat(3 - s)}${m.timed && bestOf(m.id) ? ` <small>⏱ ${bestOf(m.id)}초</small>` : ''}</div>`;
      b.addEventListener('click', () => { if (!open) { window.SND.play('dud'); return; } window.SND.play('click'); startMission(id, i); });
      grid.appendChild(b);
    });
  }
  $('#zone-back').addEventListener('click', goMap);

  /* ---------- 출동 ---------- */
  function startMission(zoneId, i) {
    curZone = zoneId;
    show('scr-mission');
    const z = ZONES.find(x => x.id === zoneId);
    window.MISSION.start(z, MISSIONS[zoneId][i], i, onMissionEnd);
  }
  $('#m-exit').addEventListener('click', () => goZone(curZone));

  let lastRes = null;
  function onMissionEnd(res) {
    lastRes = res;
    if (res.ok && res.stars > starsOf(res.mission.id)) { save.stars[res.mission.id] = res.stars; persist(); }
    // 시간 도전: 해낸 판의 시간만 최고 기록으로
    const prevBest = bestOf(res.mission.id), newBest = !!(res.ok && res.mission.timed && (!prevBest || res.elapsed < prevBest));
    if (newBest) { save.best = save.best || {}; save.best[res.mission.id] = res.elapsed; persist(); }
    show('scr-result');
    const st = res.st, d = window.SIM.derive(st);
    window.SCREENS.drawResult($('#svg-result'), st, d);
    $('#r-where').textContent = `${res.zone.icon} ${res.zone.name} · ${kindOf(res.mission)} ${res.idx + 1} ${res.ok ? '완료' : ''}`;
    const t = $('#r-title');
    t.textContent = res.ok ? (isTrain(res.mission) ? '훈련 통과!' : res.mission.practice ? '과제 완료!' : '딸깍! 해결!') : (res.gaveUp ? (coached(res.mission) ? '잠깐 쉬어 가요' : '수리 기사님 호출…') : '앗, 이런!');
    t.classList.toggle('fail', !res.ok);
    const stars = $('#r-stars'); stars.textContent = '';
    for (let i = 0; i < 3; i++) setTimeout(() => { stars.textContent += i < res.stars ? '⭐' : '☆'; if (i < res.stars) window.SND.play('star'); }, 250 + i * 260);
    const rec = res.ok && res.mission.timed ? (newBest ? (prevBest ? ` · 🎉 새 기록! (전 ${prevBest}초)` : ' · 첫 기록!') : ` · 최고 기록 ${prevBest}초`) : '';
    $('#r-stats').textContent = res.ok && res.mission.drill ? `${res.elapsed}초 · 헛손질 ${res.wrong}번${rec}` : res.ok ? `살펴보기 ${res.looks}번 · ${res.elapsed}초 · 헛손질 ${res.wrong}번` + (res.looks === 0 ? ' — 다음엔 먼저 살펴봐요!' : '') : (res.failMsg || '');
    $('#r-learn').innerHTML = '🧠 <b>기억하기</b><br>' + res.mission.learn;
    $('#r-retry').textContent = '↺ 다시';
    $('#r-thanks').innerHTML = `${res.mission.face} ${res.mission.student}: “${res.ok ? res.mission.thanks : res.gaveUp && !coached(res.mission) ? '기사님 덕분에 됐어요! 다음엔 같이 해 봐요.' : '아직 안 됐어요… 다시 봐 주세요!'}”`;
    const list = MISSIONS[res.zone.id];
    const hasNext = res.ok && res.idx + 1 < list.length;
    const nb = $('#r-next');
    nb.textContent = hasNext ? `다음 ${kindOf(res.mission)} ▶` : (res.ok ? '구역 목록 ▶' : '구역 목록');
    nb.onclick = () => { if (hasNext) startMission(res.zone.id, res.idx + 1); else goZone(res.zone.id); };
  }
  $('#r-retry').addEventListener('click', () => { if (lastRes) startMission(lastRes.zone.id, lastRes.idx); });

  window.MISSION.bind();
  if (window.TRAIN) window.TRAIN.bind();
  window.__app = { goMap, goZone, startMission, save: () => save };

  // 주소로 바로 가기: ?go=power-3 (수업 시간에 특정 출동 열기)
  const go = new URLSearchParams(location.search).get('go');
  const m = go && /^(\w+)-(\d+)$/.exec(go);
  if (m && MISSIONS[m[1]] && MISSIONS[m[1]][+m[2] - 1]) startMission(m[1], +m[2] - 1);
  else if (go === 'rush') goZone('rush');
  else goTitle();
})();
