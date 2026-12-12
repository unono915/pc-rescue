/* 출동 한 번을 진행한다: 그리기, 누르기·꾹 누르기·끌어 꽂기, 살펴보기, 힌트, 판정. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const { el, g, defs } = window.ISO;
  const SIM = window.SIM, ART = window.ART;

  const TRAY = [[90, 520], [190, 520], [290, 520], [90, 640], [190, 640], [290, 640], [390, 640]];
  const HOLD_MS = 1600;
  const IDLE_HINT_MS = 12000;

  let M = null;        // 진행 중인 출동
  let onEnd = null;    // 끝났을 때 부르는 함수
  let raf = 0;

  const svg = () => $('#svg-scene');

  function toast(msg, bad) {
    const t = $('#toast'); if (!msg) return;
    t.textContent = msg; t.className = 'on' + (bad ? ' bad' : '');
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.className = ''; }, 2600);
  }

  function start(zone, mission, idx, endCb) {
    onEnd = endCb;
    if (window.TRAIN) window.TRAIN.stop();
    const st = SIM.create(mission.init);
    M = { zone, m: mission, idx, st, view: 'front', wrong: 0, hintLevel: 0, pointerHint: false,
      patience: 1, t0: performance.now(), lastAct: performance.now(), looks: new Map(), done: false,
      lastScreen: null, drag: null, hold: null, target: null, gaveUp: false, drill: !!mission.drill };
    $('#scr-mission').classList.toggle('drill', M.drill);
    $('#t-giveup').textContent = M.drill ? '🏳️ 그만하기' : '🧰 수리 맡기기';
    $('#m-looks-h').textContent = '🔍 살펴본 것';
    // 호출 카드
    $('#m-where').textContent = `${zone.icon} ${zone.name} · ${mission.drill ? '훈련' : '출동'} ${idx + 1}`;
    $('#m-call').innerHTML = `<div class="who"><div class="face" style="background:${mission.faceBg}">${mission.face}</div>
      <div><div class="title" style="font-size:20px">${mission.student} ${mission.seat ? ` (${mission.seat}번 자리)` : ''}</div><div class="muted">${mission.role || '방금 출동 요청'}</div></div></div>
      <div class="say">“${mission.call}”</div>`;
    $('#m-looks').innerHTML = '<div class="muted">마우스를 물건 위에 올리면 살펴볼 수 있어요.</div>';
    $('#m-wrong').textContent = '✋ 0';
    $('#m-coach').classList.remove('on');
    $('#os').classList.remove('on');
    $('#t-hint').disabled = false;
    setView('front');
    // 구역 첫 출동에서는 처음부터 살펴보기 안내
    if (M.drill) window.TRAIN.start(mission, drillCtx());
    if (idx === 0) showHint(0, true);
    cancelAnimationFrame(raf);
    let last = performance.now();
    const loop = (now) => {
      if (!M || M.done) return;
      const dt = Math.min(100, now - last); last = now;
      const before = SIM.derive(M.st).screen;
      SIM.tick(M.st, dt);
      const d = SIM.derive(M.st);
      if (d.screen !== before || d.screen !== M.lastScreen) { M.lastScreen = d.screen; if (!M.drag) render(); if (d.screen === 'desktop' && before === 'boot') window.SND.play('boot'); }
      // 기다리는 마음
      M.patience = Math.max(0, 1 - (now - M.t0) / (M.m.time * 1000));
      $('#m-patience').style.width = (M.patience * 100).toFixed(1) + '%';
      // 오래 멈춰 있으면 첫 힌트
      if (M.hintLevel === 0 && now - M.lastAct > IDLE_HINT_MS) showHint(0);
      // 꾹 누르기 진행
      if (M.hold) {
        const p = Math.min(1, (now - M.hold.t) / HOLD_MS);
        $('#m-hold-fg').style.strokeDashoffset = (163.4 * (1 - p)).toFixed(1);
        if (p >= 1) { const h = M.hold; M.hold = null; $('#m-hold').style.display = 'none'; doAct('pcPowerLong'); }
      }
      check();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function stop() { if (window.TRAIN) window.TRAIN.stop(); if (M) M.done = true; cancelAnimationFrame(raf); $('#os').classList.remove('on'); }

  function setView(v) {
    if (!M) return;
    M.view = v;
    $('#t-front').classList.toggle('on', v === 'front');
    $('#t-back').classList.toggle('on', v === 'back');
    $('#m-backhelp').style.display = v === 'back' ? 'inline-flex' : 'none';
    if (M.target === 'viewBack' && v === 'back') M.target = null;
    render();
  }

  /* ---------------- 그리기 ---------------- */
  function render() {
    const s = svg();
    while (s.firstChild) s.removeChild(s.firstChild);
    defs(s);
    if (M.drill) { window.SCREENS.drawZoneBg(s); M.hotPos = {}; return; }
    const d = SIM.derive(M.st);
    if (M.view === 'front') {
      M.hotPos = ART.drawFront(s, M.st, d, { shirt: M.m.faceBg });
      M.back = null;
    } else {
      M.back = ART.drawBack(s, M.st, d, M.m);
      M.hotPos = { tap: M.back.sw };
      drawCables(s, M.back);
    }
    drawTarget(s);
  }

  // 지금 연결 정보로 선 그리기
  function cableIds() {
    const ids = Object.keys(M.st.cables).filter(id => M.st.cables[id] !== undefined);
    return ids.filter(id => SIM.CABLE_INFO[id]);
  }
  function endPos(id, back) {
    const port = M.st.cables[id];
    if (port && back.pos[port]) return back.pos[port];
    // 바닥 자리는 선마다 고정 (다른 선을 꽂아도 움직이지 않게)
    const i = cableIds().indexOf(id);
    return TRAY[Math.max(0, i) % TRAY.length];
  }
  function cablePath(a, e, plugged) {
    const c1 = [a[0], a[1] + 90], c2 = plugged ? [e[0], e[1] + 140] : [e[0], e[1] + 90];
    return `M${a[0]} ${a[1]} C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${e[0]} ${e[1] + 18}`;
  }
  function drawCables(s, back) {
    const layer = g(s, { id: 'cables' });
    cableIds().forEach(id => {
      const info = SIM.CABLE_INFO[id];
      const a = back.anchors[id] || [600, 120];
      const e = endPos(id, back);
      const plugged = !!M.st.cables[id];
      const cg = g(layer, { 'data-cable': id, 'data-look-cable': id });
      el(cg, 'path', { d: cablePath(a, e, plugged), stroke: info.color, 'stroke-width': id === 'mouse' || id === 'keyboard' || id === 'headset' ? 5 : 8, fill: 'none', 'stroke-linecap': 'round', class: 'cable-line' });
      const head = ART.plugShape(cg, e, info.kind, info.color, { class: 'plug-head' });
      el(head, 'circle', { cx: e[0], cy: e[1] + 6, r: 26, fill: 'transparent' });
      if (!plugged) {
        el(cg, 'text', { x: e[0], y: e[1] + 44, 'font-size': 14, 'text-anchor': 'middle', 'font-family': 'Jua, sans-serif', fill: '#3D3A4F' }, info.name);
      }
    });
  }

  function drawTarget(s) {
    if (!M.target) return;
    let p = null;
    if (M.target === 'viewBack') return; // 버튼 쪽을 깜빡인다
    if (M.hotPos && M.hotPos[M.target]) p = M.hotPos[M.target];
    if (!p) return;
    el(s, 'circle', { cx: p[0], cy: p[1], r: 22, fill: 'none', stroke: '#FF7A6B', 'stroke-width': 4, class: 'pulse-ring', 'pointer-events': 'none' });
  }

  /* ---------------- 행동 ---------------- */
  function doAct(a, arg) {
    if (!M || M.done) return;
    M.lastAct = performance.now();
    const r = SIM.act(M.st, a, arg);
    if (r.wrong) {
      M.wrong++; $('#m-wrong').textContent = '✋ ' + M.wrong;
      window.SND.play('wrong'); toast(r.msg, true);
    } else {
      window.SND.play(r.sfx || 'click');
      if (r.msg) toast(r.msg);
    }
    if (M.target && (M.target === a || (M.target === 'keyboard' && a === 'wake'))) M.target = null;
    if (!M.drag) render();
    syncOS();
    check();
    return r;
  }

  function check() {
    if (!M || M.done || M.drill) return;
    const d = SIM.derive(M.st);
    const failMsg = M.m.fail && M.m.fail(M.st);
    if (failMsg && (!M.m.doneWhen || M.m.doneWhen(M.st) || M.st.lostWork)) return finish(false, failMsg);
    if (M.m.doneWhen && !M.m.doneWhen(M.st)) return;
    if (M.m.win(M.st, d)) finish(true);
  }

  function finish(ok, failMsg) {
    if (M.done) return;
    M.done = true;
    if (M.drill) window.TRAIN.stop();
    $('#m-hold').style.display = 'none';
    const elapsed = Math.round((performance.now() - M.t0) / 1000);
    let stars = 0;
    if (ok) {
      stars = 3;
      if (M.wrong >= 1) stars--;
      if (M.wrong >= 3) stars--;
      if (M.pointerHint) stars--;
      if (!M.drill && M.looks.size === 0) stars--; // 살펴보지 않고 바로 고치면 별 하나 덜
      if (M.patience <= 0) stars--;
      stars = Math.max(1, stars);
    }
    const res = { ok, stars, wrong: M.wrong, looks: M.looks.size, elapsed, failMsg, gaveUp: M.gaveUp, st: M.st, mission: M.m, zone: M.zone, idx: M.idx };
    setTimeout(() => { $('#os').classList.remove('on'); if (onEnd) onEnd(res); }, ok ? 1100 : 900);
    if (ok) window.SND.play('success');
  }

  // 훈련소 훈련이 출동 틀(헛손질·힌트·별·결과)과 주고받는 통로
  function drillCtx() {
    const mine = M;
    const alive = () => M === mine && !M.done;
    return {
      ok(msg, sfx) { if (!alive()) return; M.lastAct = performance.now(); window.SND.play(sfx || 'click'); if (msg) toast(msg); },
      wrong(msg) {
        if (!alive()) return;
        M.lastAct = performance.now(); M.wrong++; $('#m-wrong').textContent = '✋ ' + M.wrong;
        window.SND.play('wrong'); toast(msg, true);
        if (M.m.maxWrong && M.wrong >= M.m.maxWrong) finish(false, M.m.failMsg);
      },
      tip(msg) { if (!alive()) return; M.lastAct = performance.now(); window.SND.play('look'); toast(msg); },
      touch() { if (alive()) M.lastAct = performance.now(); },
      win() { if (alive()) finish(true); },
      fail(msg) { if (alive()) finish(false, msg); }
    };
  }

  function showHint(level, quiet) {
    const h = M.m.hints[Math.min(level, M.m.hints.length - 1)];
    M.hintLevel = Math.max(M.hintLevel, level + 1);
    $('#m-coach-text').innerHTML = h.text;
    $('#m-coach').classList.add('on');
    if (level >= 1 && M.drill) { M.pointerHint = true; window.TRAIN.point(); }
    else if (level >= 1) {
      M.pointerHint = true; M.target = h.target || null;
      $('#t-back').classList.toggle('pulse-btn', h.target === 'viewBack' && M.view !== 'back');
      if (h.target === 'screen' && M.view !== 'front') setView('front'); else render();
    }
    if (!quiet) window.SND.play('look');
  }

  /* ---------------- 살펴보기 ---------------- */
  function addLook(key, name, value, tone) {
    const was = M.looks.get(key);
    M.looks.set(key, { name, value, tone });
    if (!was || was.value !== value) window.SND.play('look');
    const box = $('#m-looks');
    box.innerHTML = [...M.looks.values()].map(l => `✅ ${l.name} — <b class="${l.tone}">${l.value}</b>`).join('<br>');
  }
  function lookTone(key, d, st) {
    if (key === 'pcLed') return d.pcLed === 'on' ? 'ok' : d.pcLed === 'blink' ? 'mid' : 'bad';
    if (key === 'monLed') return d.monLed === 'on' ? 'ok' : d.monLed === 'blink' ? 'mid' : 'bad';
    if (key === 'screen') return d.screen === 'desktop' ? 'ok' : (d.screen === 'boot' ? 'mid' : 'bad');
    if (key === 'tap') return st.tap ? 'ok' : 'bad';
    return (key === 'keyboard' ? d.keyboardOk : d.mouseOk) ? 'ok' : 'bad';
  }
  function cableLook(id) {
    const info = SIM.CABLE_INFO[id];
    const port = M.st.cables[id];
    const where = !port ? '빠져 있음' : ({
      'gpu-hdmi': '그래픽카드 HDMI', 'gpu-dp': '그래픽카드 DP', 'mb-hdmi': '메인보드 HDMI', 'pc-power': '본체 전원 구멍',
      'jack-green': '초록 구멍', 'jack-pink': '분홍 구멍', 'mb-lan': '랜선 구멍'
    }[port] || (port.startsWith('tap') ? '멀티탭' : port.includes('usb') ? 'USB 구멍' : port));
    return { name: info.name, value: where, tone: port ? 'ok' : 'bad' };
  }
  function showTip(e, text) {
    const tip = $('#m-tip');
    const r = $('#stage').getBoundingClientRect(), sc = r.width / 1280;
    tip.textContent = text; tip.style.display = 'block';
    tip.style.left = ((e.clientX - r.left) / sc + 16) + 'px'; tip.style.top = ((e.clientY - r.top) / sc + 14) + 'px';
  }

  /* ---------------- 입력 ---------------- */
  function svgPoint(e) {
    const s = svg(), pt = s.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(s.getScreenCTM().inverse());
  }

  function bind() {
    const s = svg();
    s.addEventListener('contextmenu', (e) => e.preventDefault());
    s.addEventListener('pointerdown', (e) => {
      if (!M || M.done || e.button !== 0) return;
      const cab = e.target.closest('[data-cable]');
      if (cab && M.view === 'back') {
        const id = cab.getAttribute('data-cable');
        M.drag = { id, from: M.st.cables[id] || null, node: cab };
        s.classList.add('dragging');
        s.setPointerCapture(e.pointerId);
        cab.parentNode.appendChild(cab);
        return;
      }
      const hot = e.target.closest('[data-hot]');
      if (!hot) return;
      const id = hot.getAttribute('data-hot');
      if (id === 'pcPower') {
        const p = svgPoint(e);
        M.hold = { t: performance.now() };
        const h = $('#m-hold'); h.style.left = p.x + 'px'; h.style.top = (p.y - 46) + 'px';
        $('#m-hold-fg').style.strokeDashoffset = '163.4';
        setTimeout(() => { if (M && M.hold) h.style.display = 'flex'; }, 250);
        s.setPointerCapture(e.pointerId);
      }
    });
    s.addEventListener('pointermove', (e) => {
      if (!M) return;
      if (M.drag) {
        const p = svgPoint(e);
        const info = SIM.CABLE_INFO[M.drag.id];
        const a = M.back.anchors[M.drag.id] || [600, 120];
        const n = M.drag.node;
        n.querySelector('.cable-line').setAttribute('d', cablePath(a, [p.x, p.y - 10], false));
        const head = n.querySelector('.plug-head');
        const e0 = endPos(M.drag.id, M.back);
        head.setAttribute('transform', `translate(${p.x - e0[0]} ${p.y - 10 - e0[1]})`);
        n.querySelectorAll('text').forEach(t => t.setAttribute('display', 'none'));
        return;
      }
      const look = e.target.closest('[data-look],[data-look-cable]');
      if (!look) { $('#m-tip').style.display = 'none'; return; }
      const d = SIM.derive(M.st);
      if (look.hasAttribute('data-look-cable')) {
        const c = cableLook(look.getAttribute('data-look-cable'));
        addLook('cable-' + look.getAttribute('data-look-cable'), c.name, c.value, c.tone);
        showTip(e, `${c.name}: ${c.value}`);
      } else {
        const k = look.getAttribute('data-look');
        const v = ART.LOOK[k](d, M.st);
        addLook(k, ART.LOOK_NAME[k], v, lookTone(k, d, M.st));
        showTip(e, `${ART.LOOK_NAME[k]}: ${v}`);
      }
    });
    s.addEventListener('pointerleave', () => { $('#m-tip').style.display = 'none'; });
    s.addEventListener('pointerup', (e) => {
      if (!M || M.done) return;
      if (M.drag) {
        const drag = M.drag; M.drag = null; s.classList.remove('dragging');
        const p = svgPoint(e);
        // 가장 가까운 구멍 찾기
        let best = null, bd = 40;
        for (const id in M.back.pos) {
          if (id === 'tap1') continue;
          const q = M.back.pos[id], dd = Math.hypot(q[0] - p.x, q[1] - (p.y - 10));
          if (dd < bd) { bd = dd; best = id; }
        }
        if (best && best !== drag.from) {
          const r = doAct('plug', { cable: drag.id, port: best });
          if (r && r.reject && drag.from) { /* 원래 자리에 그대로 */ }
        } else if (!best && drag.from) {
          doAct('unplug', { cable: drag.id, goodPort: M.m.good ? M.m.good[drag.id] : undefined });
        } else render();
        return;
      }
      if (M.hold) {
        const held = performance.now() - M.hold.t;
        M.hold = null; $('#m-hold').style.display = 'none';
        if (held < HOLD_MS) doAct('pcPowerShort');
        return;
      }
      const hot = e.target.closest('[data-hot]');
      if (!hot || e.button !== 0) return;
      const id = hot.getAttribute('data-hot');
      if (id === 'monPower') doAct('monPower');
      else if (id === 'monInput') doAct('monInput');
      else if (id === 'tap') doAct('tap');
      else if (id === 'keyboard') doAct('wake', 'keyboard');
      else if (id === 'mouse') doAct('wake', 'mouse');
      else if (id === 'screen') openOS();
    });
    s.addEventListener('pointercancel', () => { if (M) { M.hold = null; M.drag = null; $('#m-hold').style.display = 'none'; render(); } });

    // 진짜 키보드: 잠든 컴퓨터 깨우기, 크게 본 화면에서 Ctrl+S
    window.addEventListener('keydown', (e) => {
      if (!M || M.done || M.drill || !$('#scr-mission').classList.contains('on')) return;
      if ($('#os').classList.contains('on')) {
        if (e.key === 'Escape') { closeOS(); return; }
        if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); if (M.st.unsaved) { doAct('save'); toast('Ctrl+S 로 저장했어요! 👍'); } }
        return;
      }
      if (M.st.sleep && SIM.derive(M.st).keyboardOk) doAct('wake', 'keyboard');
    });

    $('#t-front').addEventListener('click', () => setView('front'));
    $('#t-back').addEventListener('click', () => { $('#t-back').classList.remove('pulse-btn'); setView('back'); });
    $('#t-hint').addEventListener('click', () => { if (M && !M.done) showHint(M.hintLevel === 0 ? 0 : 1); });
    $('#t-giveup').addEventListener('click', () => {
      if (!M || M.done) return;
      M.gaveUp = true;
      finish(false, M.drill ? '훈련을 멈췄어요. 힌트를 보면서 다시 해 볼까요?' : '수리 기사님이 와서… 금방 고치고 가셨어요. 이번엔 직접 해 볼까요?');
    });

    // 크게 본 화면
    $('#os-close').addEventListener('click', closeOS);
    $('#os-startbtn').addEventListener('click', () => { doAct('startMenu'); });
    $('#os-power').addEventListener('click', () => $('#os-power-menu').classList.toggle('on'));
    $('#os-save').addEventListener('click', () => { if (M.st.unsaved) doAct('save'); });
    document.querySelectorAll('[data-os]').forEach(b => b.addEventListener('click', () => {
      const a = b.getAttribute('data-os');
      $('#os-power-menu').classList.remove('on');
      if (a === 'shutdown' && M.st.unsaved && !M.st.saved) { M.st.startMenu = false; syncOS(); $('#os-dialog').classList.add('on'); return; }
      doAct(a);
      if (a === 'sleepMenu' || a === 'restart') closeOS();
    }));
    document.querySelectorAll('[data-dlg]').forEach(b => b.addEventListener('click', () => {
      const a = b.getAttribute('data-dlg');
      $('#os-dialog').classList.remove('on');
      if (a === 'save') { doAct('save'); doAct('shutdown'); }
      else if (a === 'nosave') doAct('shutdownNoSave');
    }));
  }

  function openOS() {
    const d = SIM.derive(M.st);
    if (d.screen !== 'desktop') { toast(d.screen === 'off' ? '화면이 꺼져 있어서 볼 게 없어요.' : '화면이 안 나와서 볼 게 없어요.'); window.SND.play('dud'); return; }
    if (!d.mouseOk) { toast('마우스가 연결되지 않아서 화면을 다룰 수 없어요.'); return; }
    M.lastAct = performance.now();
    if (M.target === 'screen') { M.target = null; render(); }
    $('#os').classList.add('on');
    syncOS();
  }
  function closeOS() { $('#os').classList.remove('on'); $('#os-dialog').classList.remove('on'); $('#os-power-menu').classList.remove('on'); if (M) { M.st.startMenu = false; render(); } }
  function syncOS() {
    if (!M) return;
    const st = M.st;
    $('#os-start').classList.toggle('on', !!st.startMenu);
    if (!st.startMenu) $('#os-power-menu').classList.remove('on');
    $('#os-doc').style.display = (st.unsaved || st.saved) && M.m.id === 'power-6' ? 'block' : 'none';
    $('#os-doctitle').textContent = (st.unsaved ? '*' : '') + '감상문.txt — 메모장';
    $('#os-docname').textContent = st.unsaved ? '감상문*' : '감상문';
    $('#os-black').classList.toggle('on', st.shuttingDown > 0 || (!st.pcOn && st.properShutdown));
    if (st.shuttingDown > 0) setTimeout(() => { if (M && !M.st.pcOn) { closeOS(); } }, 1900);
  }

  // 테스트·디버그용 (게임 진행에는 쓰지 않는다)
  window.__pc = { get M() { return M; }, act: doAct, derive: () => M && SIM.derive(M.st), setView };

  window.MISSION = { start, stop, bind, toast };
})();
