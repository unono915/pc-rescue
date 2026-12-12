/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 화면 전환, 진행 기록, 지도·구역 화면 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const { ZONES, MISSIONS } = window.DATA;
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
  function fit() {
    const sc = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    $('#stage').style.transform = `scale(${sc})`;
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
  /* ---------- 지도 ---------- */
  let selected = 'train';
  function goMap() {
    show('scr-map');
    $('#map-rank').textContent = rank();
    $('#map-stars').textContent = `⭐ ${totalStars()} / ${totalMax()}`;
    drawMap();
  }
  function drawMap() {
    const labels = window.SCREENS.drawMap($('#svg-map'), ZONES, save, selected, pickZone);
    const box = $('#map-labels'); box.innerHTML = '';
    labels.forEach(({ z, pos }) => {
      const d = document.createElement('div');
      d.className = 'lbl' + (z.ready ? '' : ' lock') + (z.id === selected ? ' sel' : '');
      d.style.left = pos[0] + 'px'; d.style.top = pos[1] + 'px';
      const st = z.id === 'rush' ? (rushOpen() ? `🏆 ${rushBest()}` : '🔒') : z.ready ? `⭐ ${zoneStars(z.id)}/${zoneMax(z.id)}` : '🔒';
      d.innerHTML = `${z.icon} ${z.name} <span style="font-size:14px">${st}</span><small>${z.sub}</small>`;
      d.addEventListener('click', () => pickZone(z.id));
      box.appendChild(d);
    });
    const z = ZONES.find(x => x.id === selected);
    const card = $('#zone-card');
    if (z.id === 'rush') {
      const n = rushPool().length;
      card.innerHTML = `<div class="title h">${z.icon} ${z.name}</div><p>${z.desc}</p>
        <div class="foot"><span style="font-size:18px">🏆 최고 기록 ⭐ ${rushBest()} <span class="muted">${rushOpen() ? `섞일 출동 ${n}가지` : `해결한 출동 ${n}/${RUSH_NEED}`}</span></span>
        <button class="btn coral small" id="zone-go">${rushOpen() ? '들어가기' : '살펴보기'}</button></div>`;
      $('#zone-go').addEventListener('click', () => { window.SND.play('click'); goZone('rush'); });
    } else if (z.ready) {
      const n = MISSIONS[z.id].length, cleared = MISSIONS[z.id].filter(m => starsOf(m.id) > 0).length;
      card.innerHTML = `<div class="title h">${z.icon} ${z.name}</div><p>${z.desc}</p>
        <div class="foot"><span style="font-size:18px">⭐ ${zoneStars(z.id)} / ${zoneMax(z.id)} <span class="muted">${z.id === 'train' ? '훈련' : '출동'} ${cleared}/${n}</span></span>
        <button class="btn coral small" id="zone-go">들어가기</button></div>`;
      $('#zone-go').addEventListener('click', () => { window.SND.play('click'); goZone(z.id); });
    } else {
      card.innerHTML = `<div class="title h">${z.icon} ${z.name}</div><p>${z.sub} — 다음 업데이트에서 열려요.<br>지금은 ${ZONES.filter(x => x.ready).map(x => x.icon + ' ' + x.name).join(', ')}에 갈 수 있어요.</p>`;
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
    if (id === 'rush') { rushLobby(); return; }
    window.SCREENS.drawZoneBg($('#svg-zone'));
    const z = ZONES.find(x => x.id === id);
    $('#zone-head').innerHTML = `<h2 class="title">${z.icon} ${z.name}</h2><p>${z.desc}</p>`;
    $('#zone-stars').textContent = `⭐ ${zoneStars(id)} / ${zoneMax(id)}`;
    const grid = $('#mission-grid'); grid.innerHTML = '';
    MISSIONS[id].forEach((m, i) => {
      const open = unlocked(id, i);
      const b = document.createElement('button');
      b.className = 'mcard' + (open ? '' : ' lock');
      const s = starsOf(m.id);
      b.innerHTML = `<div class="num">${isTrain(m) ? '훈련' : '출동'} ${i + 1}${m.skill ? ' · ' + m.skill : ''}</div><div class="face" style="background:${m.faceBg}">${open ? m.face : '🔒'}</div>
        <div class="who">${m.student}</div><div class="say">${open ? '“' + m.call.split('\n')[0] + '”' : '앞 출동을 해결하면 열려요'}</div>
        <div class="st">${'⭐'.repeat(s)}${'☆'.repeat(3 - s)}</div>`;
      b.addEventListener('click', () => { if (!open) { window.SND.play('dud'); return; } window.SND.play('click'); startMission(id, i); });
      grid.appendChild(b);
    });
  }
  $('#zone-back').addEventListener('click', goMap);

  /* ---------- 출동 ---------- */
  function startMission(zoneId, i) {
    curZone = zoneId; R = null;
    show('scr-mission');
    const z = ZONES.find(x => x.id === zoneId);
    window.MISSION.start(z, MISSIONS[zoneId][i], i, onMissionEnd);
  }
  $('#m-exit').addEventListener('click', () => { if (R && !R.over) { R.over = true; keepBest(); } $('#m-between').classList.remove('on'); goZone(curZone); });

  let lastRes = null;
  function onMissionEnd(res) {
    lastRes = res;
    if (res.ok && res.stars > starsOf(res.mission.id)) { save.stars[res.mission.id] = res.stars; persist(); }
    show('scr-result');
    const st = res.st, d = window.SIM.derive(st);
    window.SCREENS.drawResult($('#svg-result'), st, d);
    $('#r-where').textContent = `${res.zone.icon} ${res.zone.name} · ${isTrain(res.mission) ? '훈련' : '출동'} ${res.idx + 1} ${res.ok ? '완료' : ''}`;
    const t = $('#r-title');
    t.textContent = res.ok ? (isTrain(res.mission) ? '훈련 통과!' : '딸깍! 해결!') : (res.gaveUp ? (isTrain(res.mission) ? '잠깐 쉬어 가요' : '수리 기사님 호출…') : '앗, 이런!');
    t.classList.toggle('fail', !res.ok);
    const stars = $('#r-stars'); stars.textContent = '';
    for (let i = 0; i < 3; i++) setTimeout(() => { stars.textContent += i < res.stars ? '⭐' : '☆'; if (i < res.stars) window.SND.play('star'); }, 250 + i * 260);
    $('#r-stats').textContent = res.ok && res.mission.drill ? `${res.elapsed}초 · 헛손질 ${res.wrong}번` : res.ok ? `살펴보기 ${res.looks}번 · ${res.elapsed}초 · 헛손질 ${res.wrong}번` + (res.looks === 0 ? ' — 다음엔 먼저 살펴봐요!' : '') : (res.failMsg || '');
    $('#r-learn').innerHTML = '🧠 <b>기억하기</b><br>' + res.mission.learn;
    $('#r-retry').textContent = '↺ 다시';
    $('#r-thanks').innerHTML = `${res.mission.face} ${res.mission.student}: “${res.ok ? res.mission.thanks : res.gaveUp && !isTrain(res.mission) ? '기사님 덕분에 됐어요! 다음엔 같이 해 봐요.' : '아직 안 됐어요… 다시 봐 주세요!'}”`;
    const list = MISSIONS[res.zone.id];
    const hasNext = res.ok && res.idx + 1 < list.length;
    const nb = $('#r-next');
    nb.textContent = hasNext ? (isTrain(res.mission) ? '다음 훈련 ▶' : '다음 출동 ▶') : (res.ok ? '구역 목록 ▶' : '구역 목록');
    nb.onclick = () => { if (hasNext) startMission(res.zone.id, res.idx + 1); else goZone(res.zone.id); };
  }
  $('#r-retry').addEventListener('click', () => { if (R && R.over) { startRush(); return; } if (lastRes) startMission(lastRes.zone.id, lastRes.idx); });

  /* ---------- 종합 출동 (무한 모드) ----------
     해결한 적 있는 출동이 섞여 연달아 들어온다. 하트 3개: 못 고치거나, 기다리는 마음이 다 닳거나,
     수리 맡기기를 하면 하나씩 준다. 해결할수록 친구들이 급해져(기다리는 시간이 짧아져) 어려워진다. */
  const RUSH_ZONES = ['power', 'connect', 'window', 'keys', 'net'];
  const RUSH_NEED = 5;
  const rushPool = () => RUSH_ZONES.flatMap(z => (MISSIONS[z] || []).filter(m => starsOf(m.id) > 0).map(m => ({ z, m })));
  const rushOpen = () => rushPool().length >= RUSH_NEED;
  const rushBest = () => (save.rush && save.rush.best) || 0;
  const hearts = (n) => '❤️'.repeat(n) + '🤍'.repeat(3 - n);
  let R = null;

  function rushLobby() {
    const z = ZONES.find(x => x.id === 'rush');
    window.SCREENS.drawZoneBg($('#svg-zone'));
    $('#zone-head').innerHTML = `<h2 class="title">${z.icon} ${z.name}</h2><p>${z.desc}</p>`;
    $('#zone-stars').textContent = `🏆 최고 기록 ⭐ ${rushBest()}`;
    const n = rushPool().length, open = rushOpen();
    const grid = $('#mission-grid'); grid.innerHTML = '';
    const c = document.createElement('div'); c.className = 'card rush-lobby';
    c.innerHTML = `<div class="rush-rules">
        <div><b>📞</b><span>지금까지 <b>해결한 출동</b>이 섞여서 쉬지 않고 들어와요. ${open ? `(지금 <b>${n}가지</b>)` : ''}</span></div>
        <div><b>❤️</b><span>하트는 3개. 못 고치거나, <b>기다리는 마음</b>이 다 닳거나, 수리 맡기기를 하면 하나씩 줄어요.</span></div>
        <div><b>⏩</b><span>고칠수록 친구들이 더 급해져요. 기다려 주는 시간이 점점 짧아져요!</span></div>
        <div><b>🏆</b><span>별을 모아 <b>최고 기록</b>에 도전! 먼저 살펴보고 헛손질 없이 고치면 별이 많아요.</span></div>
      </div>
      <div class="rush-go">${open ? `<div class="rush-best">🏆 최고 기록<br><b>⭐ ${rushBest()}</b>${save.rush && save.rush.solved ? `<small>해결 ${save.rush.solved}건</small>` : ''}</div><button class="btn coral" id="rush-start">🚨 출동 시작</button>`
        : `<div class="rush-best">🔒 아직 닫혀 있어요<br><small>여러 구역에서 출동을 <b>${RUSH_NEED}개</b> 이상 해결하면 열려요.<br>지금 <b>${n}/${RUSH_NEED}</b></small></div>`}</div>`;
    grid.appendChild(c);
    const b = c.querySelector('#rush-start'); if (b) b.addEventListener('click', () => { window.SND.play('click'); startRush(); });
  }

  // 대기 줄 채우기: 방금 나온 출동·구역은 피해서 고른다
  function fillQueue() {
    const pool = rushPool();
    while (R.queue.length < 4) {
      const recent = R.queue.concat(R.recent).slice(-4).map(x => x.m.id);
      const lastZ = (R.queue[R.queue.length - 1] || R.recent[R.recent.length - 1] || {}).z;
      let cand = pool.filter(x => !recent.includes(x.m.id) && x.z !== lastZ);
      if (!cand.length) cand = pool.filter(x => !recent.includes(x.m.id));
      if (!cand.length) cand = pool;
      R.queue.push(cand[Math.floor(Math.random() * cand.length)]);
    }
  }
  const rushHud = () => `${hearts(R.hearts)} <b>⭐ ${R.score}</b>`;
  function startRush() {
    if (!rushOpen()) { goZone('rush'); return; }
    R = { hearts: 3, n: 0, score: 0, solved: 0, missed: [], queue: [], recent: [], over: false, last: null };
    fillQueue();
    nextCall();
  }
  function nextCall() {
    $('#m-between').classList.remove('on');
    const it = R.queue.shift(); R.recent.push(it); fillQueue();
    R.n++; curZone = 'rush';
    const speed = Math.max(0.55, 1 - 0.04 * R.solved);
    const time = Math.round(it.m.time * speed);
    const wait = R.queue.slice(0, 3).map(x => x.m.face).join(' ');
    show('scr-mission');
    window.MISSION.start(ZONES.find(x => x.id === it.z), it.m, MISSIONS[it.z].indexOf(it.m), onRushEnd, {
      rush: true, time, where: `🚨 종합 출동 · 호출 ${R.n}`, hud: rushHud(),
      callExtra: `<div class="rush-queue">대기 줄 <span>${wait}</span>${speed < 1 ? ` <em>⏩ ${Math.round((1 - speed) * 100)}% 더 급해요</em>` : ''}</div>`
    });
  }
  function keepBest() {
    if (!R || R.score <= rushBest()) return false;
    save.rush = { best: R.score, solved: R.solved }; persist(); return true;
  }
  function onRushEnd(res) {
    if (!R || R.over) return;
    R.last = res;
    if (res.ok) { R.score += res.stars; R.solved++; } else { R.hearts--; if (!R.missed.some(m => m.id === res.mission.id)) R.missed.push(res.mission); }
    if (R.hearts <= 0) { rushOver(); return; }
    // 호출 사이 카드: 방금 결과와 다음 호출
    const nx = R.queue[0].m, card = $('#m-between-card');
    card.innerHTML = `<div class="title quiz-h">${res.ok ? `✅ 해결! <span class="b-stars">${'⭐'.repeat(res.stars)}</span>` : `💔 ${res.gaveUp ? '수리 기사님께 넘겼어요' : '놓쳤어요'}`}</div>
      ${res.ok ? `<p class="muted">${res.mission.face} ${res.mission.student}: “${res.mission.thanks}”</p>` : `${res.gaveUp ? '' : `<p class="muted">${res.failMsg || ''}</p>`}<div class="r-learn">🧠 <b>기억하기</b><br>${res.mission.learn}</div>`}
      <div class="b-row"><span>${hearts(R.hearts)}</span><span>⭐ <b>${R.score}</b></span><span>해결 ${R.solved}건</span></div>
      <div class="b-next"><div class="face" style="background:${nx.faceBg}">${nx.face}</div><div><small>다음 호출 · ${nx.student}${nx.seat ? ` (${nx.seat}번 자리)` : ''}</small><br>“${nx.call.replace(/\n/g, ' ')}”</div></div>
      <button class="btn coral small" id="b-go">출동 ▶ <small id="b-count"></small></button>`;
    $('#m-between').classList.add('on');
    const mine = R; let left = res.ok ? 5 : 0;
    const go = () => { clearInterval(tick); if (R === mine && !R.over && $('#m-between').classList.contains('on')) { window.SND.play('click'); nextCall(); } };
    const tick = setInterval(() => {
      if (R !== mine || !$('#m-between').classList.contains('on')) { clearInterval(tick); return; }
      if (!left) return; left--; $('#b-count').textContent = left ? `${left}` : ''; if (!left) go();
    }, 1000);
    if (left) $('#b-count').textContent = `${left}`;
    $('#b-go').addEventListener('click', go);
  }
  function rushOver() {
    R.over = true;
    const isNew = keepBest();
    $('#m-between').classList.remove('on');
    show('scr-result');
    const res = R.last, st = res.st;
    window.SCREENS.drawResult($('#svg-result'), st, window.SIM.derive(st));
    $('#r-where').textContent = `🚨 종합 출동 · 호출 ${R.n}건`;
    const t = $('#r-title'); t.textContent = '종합 출동 끝!'; t.classList.remove('fail');
    $('#r-stars').textContent = `⭐ ${R.score}`; if (R.score) window.SND.play('star');
    $('#r-stats').textContent = `해결 ${R.solved}건 · 최고 기록 ⭐ ${rushBest()}` + (isNew ? ' — 🎉 새 기록!' : '');
    $('#r-learn').innerHTML = R.missed.length ? '🧠 <b>다시 기억하기</b><br>' + R.missed.slice(0, 2).map(m => `${m.face} ${m.learn}`).join('<br>') : '🧠 <b>놓친 출동 없이</b> 끝까지 버텼어요!';
    const msg = R.solved >= 15 ? '구조대장급이에요! 컴퓨터실이 평화로워졌어요.' : R.solved >= 8 ? '대단해요! 친구들이 모두 고마워해요.' : R.solved >= 3 ? '좋아요! 다시 하면 더 많이 구할 수 있어요.' : '처음엔 다 그래요. 놓친 출동을 구역에서 다시 연습해 봐요!';
    $('#r-thanks').innerHTML = `🚨 ${msg}`;
    $('#r-retry').textContent = '↺ 다시 도전';
    const nb = $('#r-next'); nb.textContent = '종합 출동 ▶'; nb.onclick = () => goZone('rush');
  }

  window.MISSION.bind();
  if (window.TRAIN) window.TRAIN.bind();
  window.__app = { goMap, goZone, startMission, startRush, rush: () => R, save: () => save };

  // 주소로 바로 가기: ?go=power-3 (수업 시간에 특정 출동 열기)
  const go = new URLSearchParams(location.search).get('go');
  const m = go && /^(\w+)-(\d+)$/.exec(go);
  if (m && MISSIONS[m[1]] && MISSIONS[m[1]][+m[2] - 1]) startMission(m[1], +m[2] - 1);
  else if (go === 'rush') goZone('rush');
  else goTitle();
})();
