/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 출동 한 번을 진행한다: 그리기, 누르기·꾹 누르기·끌어 꽂기, 살펴보기, 힌트, 판정. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const { el, g, defs } = window.ISO;
  const SIM = window.SIM, ART = window.ART;

  // 바닥에 빠진 선 자리 (뒤에서 보기에서 살펴본 것 카드 아래쪽)
  const TRAY = [[90, 555], [190, 555], [290, 555], [90, 665], [190, 665], [290, 665], [390, 665]];
  const HOLD_MS = 1600;
  const IDLE_HINT_MS = 12000;

  let M = null;        // 진행 중인 출동
  let onEnd = null;    // 끝났을 때 부르는 함수
  let raf = 0;

  const svg = () => $('#svg-scene');

  function toast(msg, bad) {
    const t = $('#toast'); if (!msg) return;
    t.textContent = String(msg).replace(/<[^>]+>/g, ''); t.className = 'on' + (bad ? ' bad' : '');
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.className = ''; }, 2600);
  }

  const isTrain = (m) => !!m.drill && !m.desk; // 훈련소 훈련만 '훈련', 창·파일실은 화면 속 '출동'
  // 종합 출동의 복합 사건: steps(사건 수첩)가 있고, then 이 있으면 본체 쪽을 고친 뒤 화면 속(창·단축키)으로 이어진다
  const kindOf = (m) => isTrain(m) ? '훈련' : m.practice ? '과제' : m.steps ? '사건' : '출동';
  function start(zone, mission, idx, endCb) {
    onEnd = endCb;
    if (window.TRAIN) window.TRAIN.stop();
    const st = SIM.create(mission.init);
    M = { zone, m: mission, idx, st, view: 'front', wrong: 0, hintLevel: 0, pointerHint: false,
      patience: 1, t0: performance.now(), lastAct: performance.now(), looks: new Map(), done: false,
      lastScreen: null, drag: null, hold: null, target: null, gaveUp: false, drill: !!mission.drill,
      net: !!st.net, quiz: false, netSig: '', time: mission.time,
      phase: 1, switching: false, revealed: new Set(), caseAt: -1, caseLvl: 0, caseSig: '', deskHit: [] };
    $('#scr-mission').classList.toggle('drill', M.drill);
    $('#scr-mission').classList.toggle('net', M.net);
    $('#os').classList.toggle('net', M.net);
    $('#m-quiz').classList.remove('on');
    $('#m-explain').classList.remove('on');
    $('#scr-mission').classList.remove('demo'); $('#m-hand').style.display = 'none';
    $('#t-tell').classList.remove('pulse-btn');
    $('#os-netfly').classList.remove('on');
    $('#t-giveup').textContent = isTrain(mission) ? '🏳️ 그만하기' : mission.practice ? '👀 시범 보기' : '🧰 수리 맡기기';
    $('#m-looks-h').textContent = '🔍 살펴본 것';
    // 호출 카드
    $('#m-where').textContent = `${zone.icon} ${zone.name} · ${kindOf(mission)} ${idx + 1}`;
    $('#m-call').innerHTML = `<div class="who"><div class="face" style="background:${mission.faceBg}">${mission.face}</div>
      <div><div class="title" style="font-size:20px">${mission.student} ${mission.seat ? ` (${mission.seat}번 자리)` : ''}</div><div class="muted">${mission.role || '방금 출동 요청'}</div></div></div>
      <div class="say">“${mission.call}”</div>${mission.steps ? '<div class="case-note" id="m-case"></div>' : ''}${mission.explain ? '<button class="btn soft explain-btn" id="m-explain-btn">📘 메인보드·그래픽카드란?</button>' : ''}`;
    $('#m-looks').innerHTML = '<div class="muted">마우스를 물건 위에 올리면 살펴볼 수 있어요.</div>';
    // 호출 카드가 길어지면 살펴본 것 카드를 그만큼 아래로
    const lc = $('.look-card'); lc.style.top = Math.max(300, $('#m-call').offsetTop + $('#m-call').offsetHeight + 14) + 'px';
    syncPath();
    $('#m-wrong').textContent = '✋ 0';
    $('#m-coach').classList.remove('on');
    $('#os').classList.remove('on');
    $('#t-hint').disabled = false;
    setView('front');
    // 구역 첫 출동에서는 처음부터 살펴보기 안내
    if (M.drill) window.TRAIN.start(mission, drillCtx());
    if (idx === 0 && !mission.steps) showHint(0, true);
    if (mission.explain) { $('#m-explain-btn').onclick = openExplain; openExplain(); }
    if (mission.steps) caseSync(true);
    cancelAnimationFrame(raf);
    let last = performance.now();
    const loop = (now) => {
      if (!M || M.done) return;
      const dt = Math.min(100, now - last); last = now;
      const before = SIM.derive(M.st).screen;
      SIM.tick(M.st, dt);
      const d = SIM.derive(M.st);
      if (d.screen !== before || d.screen !== M.lastScreen) { M.lastScreen = d.screen; if (!M.drag) render(); if (d.screen === 'desktop' && before === 'boot') window.SND.play('boot'); }
      // 인터넷: 공유기 불빛·기다리기·저절로 다시 불러오기가 바뀌면 다시 그린다
      if (M.net) {
        const n = M.st.net, sig = [n.router, n.router === 'off' ? Math.ceil(n.routerT / 1000) : 0, n.shown, n.browser, d.net, n.site].join('|');
        if (sig !== M.netSig) { const was = M.netSig; M.netSig = sig; if (was) { if (!M.drag) render(); syncOS(); syncPath(); } }
      }
      // 기다리는 마음
      if (!M.quiz && !M.explainAt && !M.demo) M.patience = Math.max(0, 1 - (now - M.t0) / (M.time * 1000)); // 고친 뒤 말 바로잡기 동안은 멈춤
      $('#m-patience').style.width = (M.patience * 100).toFixed(1) + '%';
      // 오래 멈춰 있으면 첫 힌트 (사건은 답을 알려 주지 않는 살펴보기 안내만)
      if (M.hintLevel === 0 && now - M.lastAct > IDLE_HINT_MS) { if (M.m.steps) caseIdle(); else showHint(0); }
      if (M.m.steps) caseSync();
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

  // 알고 가기 카드: 읽는 동안은 기다리는 마음이 줄지 않는다
  function openExplain() { if (!M || M.explainAt) return; M.explainAt = performance.now(); $('#m-explain').classList.add('on'); }
  function closeExplain() {
    if (!M || !M.explainAt) return;
    M.t0 += performance.now() - M.explainAt; M.lastAct = performance.now(); M.explainAt = 0;
    $('#m-explain').classList.remove('on');
  }
  $('#m-explain-ok').addEventListener('click', closeExplain);
  $('#m-demo-retry').addEventListener('click', () => endDemo(true));
  $('#m-demo-again').addEventListener('click', () => { if (M && M.demo) runDemo(); });
  $('#m-demo-quit').addEventListener('click', () => endDemo(false));
  function stop() { if (window.TRAIN) window.TRAIN.stop(); if (M) M.done = true; cancelAnimationFrame(raf); $('#os').classList.remove('on'); $('#m-quiz').classList.remove('on'); }

  function setView(v) {
    if (!M) return;
    M.view = v;
    $('#t-front').classList.toggle('on', v === 'front');
    $('#t-back').classList.toggle('on', v === 'back');
    $('#m-backhelp').style.display = v === 'back' ? 'inline-flex' : 'none';
    $('#scr-mission').classList.toggle('back', v === 'back');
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
    // 바닥 자리는 선마다 고정 (다른 선을 꽂아도 움직이지 않게). 랜선은 공유기 쪽(오른편) 바닥에 놓인다
    if (id === 'lan') return [1090, 660];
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
      el(cg, 'path', { d: cablePath(a, e, plugged), stroke: info.color, 'stroke-width': id === 'mouse' || id === 'keyboard' || id === 'headset' || id === 'lan' ? 5 : 8, fill: 'none', 'stroke-linecap': 'round', class: 'cable-line' });
      const head = ART.plugShape(cg, e, info.kind, info.color, { class: 'plug-head' });
      el(head, 'circle', { cx: e[0], cy: e[1] + 6, r: 26, fill: 'transparent' });
      if (!plugged) {
        el(cg, 'text', { x: e[0], y: e[1] + 44, 'font-size': 14, 'text-anchor': 'middle', 'font-family': 'Jua, sans-serif', fill: '#3D3A4F' }, info.name);
      }
    });
  }

  // 크게 본 화면 안에 있는 힌트 자리 (작은 그림에서는 화면을 가리킨다)
  const OS_TARGETS = { reload: '#os-reload', neticon: '#os-neticon', browser: '#os-tbrowser', search: '[data-site=search]' };
  function drawTarget(s) {
    if (!M.target) return;
    let p = null;
    if (M.target === 'viewBack' || M.target === 'tell') return; // 버튼 쪽을 깜빡인다
    if (M.hotPos && M.hotPos[M.target]) p = M.hotPos[M.target];
    else if (OS_TARGETS[M.target] && M.hotPos) p = M.hotPos.screen;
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
    if (M.target && (M.target === a || (M.target === 'keyboard' && a === 'wake') || (M.target === 'router' && a === 'routerPower' && M.st.net.router === 'boot') ||
      (M.target === 'reload' && a === 'refresh') || (M.target === 'browser' && a === 'browserOpen') || (M.target === 'search' && a === 'site'))) M.target = null;
    if (M.net) netLooksAfter(a, arg);
    if (!M.drag) render();
    syncOS();
    syncPath();
    check();
    return r;
  }


  /* ---------------- 수리 기사님 시범 ---------------- */
  // 처음 상태로 되돌린 뒤 손가락이 실제 단추·선을 움직이며 한 단계씩 보여 준다
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  function stageXY(elm) {
    const r = $('#stage').getBoundingClientRect(), sc = r.height / 800, b = elm.getBoundingClientRect();
    return [(b.left + b.width / 2 - r.left) / sc, (b.top + b.height / 2 - r.top) / sc];
  }
  async function handTo(p) {
    const h = $('#m-hand'); h.style.display = 'block';
    h.style.left = p[0] + 'px'; h.style.top = p[1] + 'px';
    await wait(750);
  }
  async function tap() { const h = $('#m-hand'); h.classList.add('tap'); await wait(220); h.classList.remove('tap'); }
  function hotEl(id) { return svg().querySelector(`[data-hot="${id}"]`); }
  const HOT_ACT = { monPower: ['monPower'], monInput: ['monInput'], tap: ['tap'], psu: ['psu'], pcPower: ['pcPowerShort'], keyboard: ['wake', 'keyboard'], router: ['routerPower'], routerReset: ['routerReset'] };
  async function demoStep(s, mine) {
    $('#m-demo-say').innerHTML = s.say || '';
    if (s.say) await wait(900);
    if (M !== mine) return;
    if (s.phase) {
      enterDesk();
      await wait(900);
    } else if (s.view) {
      await handTo(stageXY($(s.view === 'back' ? '#t-back' : '#t-front'))); await tap();
      setView(s.view);
    } else if (s.hot) {
      const e = hotEl(s.hot); if (e) { await handTo(stageXY(e)); await tap(); }
      if (s.hot === 'screen') openOS(); else doAct(...HOT_ACT[s.hot]);
    } else if (s.look) {
      const e = svg().querySelector(`[data-look="${s.look}"]`); if (e) await handTo(stageXY(e));
      const d = SIM.derive(M.st); addLook(s.look, ART.LOOK_NAME[s.look], ART.LOOK[s.look](d, M.st), lookTone(s.look, d, M.st));
    } else if (s.ui) {
      const e = $(s.ui); await handTo(stageXY(e)); await tap();
      if (s.dbl) { await tap(); e.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); } else e.click();
    } else if (s.el) {
      const q = () => document.querySelector(`#drill-screen [data-k="${s.el}"]`);
      const e = q();
      if (e) {
        await handTo(stageXY(e));
        const b = e.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        const fire = (t, type, x, y, extra) => t.dispatchEvent(new (type.startsWith('pointer') ? PointerEvent : MouseEvent)(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true }, extra)));
        await tap();
        if (s.act === 'right') { fire(e, 'pointerdown', cx, cy, { button: 2 }); fire(e, 'contextmenu', cx, cy, { button: 2 }); }
        else if (s.act === 'dbl' || s.act === 'triple') {
          // 누르기는 쉬지 않고 이어서 보낸다 (안 보이는 탭에서 타이머가 늦어져도 두 번·세 번 딸깍으로 세어지게), 손 모양은 그다음에 따라 움직인다
          const n = s.act === 'dbl' ? 2 : 3;
          for (let k = 0; k < n; k++) { const e2 = q() || e; fire(e2, 'pointerdown', cx, cy); fire(e2, 'pointerup', cx, cy); }
          for (let k = 1; k < n; k++) { await wait(90); await tap(); }
        }
        else if (s.act === 'drag') {
          const st = $('#stage').getBoundingClientRect(), sc = st.height / 800, h = $('#m-hand'), p0 = stageXY(e);
          const tg = s.to && document.querySelector(`#drill-screen [data-k="${s.to}"]`), tb = tg && tg.getBoundingClientRect();
          const by = tb ? [(tb.left + tb.width / 2 - cx) / sc, (tb.top + tb.height / 2 - cy) / sc] : s.by;
          fire(e, 'pointerdown', cx, cy); h.style.transition = 'none'; h.classList.add('grab');
          const T0 = performance.now(), TT = 1000;
          await new Promise(res => { const f = (now) => { const k = Math.min(1, (now - T0) / TT); fire(q() || e, 'pointermove', cx + by[0] * sc * k, cy + by[1] * sc * k); h.style.left = (p0[0] + by[0] * k) + 'px'; h.style.top = (p0[1] + by[1] * k) + 'px'; if (k < 1 && M === mine) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
          fire(q() || e, 'pointerup', cx + by[0] * sc, cy + by[1] * sc); h.style.transition = ''; h.classList.remove('grab');
        } else { fire(e, 'pointerdown', cx, cy); fire(e, 'pointerup', cx, cy); }
      }
    } else if (s.plug) {
      const [id, port] = s.plug, a = M.back.anchors[id] || [600, 120], from = endPos(id, M.back), to = M.back.pos[port];
      await handTo(from);
      const n = svg().querySelector(`[data-cable="${id}"]`);
      if (n && to) {
        n.querySelectorAll('text').forEach(t => t.setAttribute('display', 'none'));
        const h = $('#m-hand'); h.classList.add('grab'); h.style.transition = 'none';
        const t0 = performance.now(), T = 1100;
        await new Promise(res => {
          const stepf = (now) => {
            const k = Math.min(1, (now - t0) / T), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            const p = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
            n.querySelector('.cable-line').setAttribute('d', cablePath(a, p, false));
            n.querySelector('.plug-head').setAttribute('transform', `translate(${p[0] - from[0]} ${p[1] - from[1]})`);
            h.style.left = p[0] + 'px'; h.style.top = p[1] + 'px';
            if (k < 1 && M === mine) requestAnimationFrame(stepf); else res();
          };
          requestAnimationFrame(stepf);
        });
        h.style.transition = ''; h.classList.remove('grab');
      }
      doAct('plug', { cable: id, port });
    }
    if (s.wait) await wait(s.wait); else await wait(1100);
  }
  async function runDemo() {
    const mine = M;
    M.demo = true; M.demoAt = performance.now();
    // 처음 상태로
    closeOS(); $('#m-coach').classList.remove('on'); $('#m-explain').classList.remove('on'); $('#m-quiz').classList.remove('on');
    M.st = SIM.create(M.m.init); M.target = null; M.looks = new Map(); M.explainAt = 0;
    if (M.m.then) {
      window.TRAIN.stop(); M.phase = 1; M.drill = false; M.switching = false; M.net = !!M.st.net; M.netSig = '';
      M.revealed = new Set(); M.caseSig = ''; M.deskHit = []; M.caseAt = -1;
      $('#scr-mission').classList.remove('drill'); $('#scr-mission').classList.toggle('net', M.net); $('#os').classList.toggle('net', M.net);
      $('#m-looks-h').textContent = '🔍 살펴본 것';
    }
    $('#m-looks').innerHTML = '<div class="muted">수리 기사님이 살펴보는 중…</div>'; syncPath();
    setView('front');
    if (M.drill) { M.demoSolved = false; window.TRAIN.start(M.m, drillCtx()); }
    $('#scr-mission').classList.add('demo');
    $('#m-demo-end').style.display = 'none';
    $('#m-demo-say').innerHTML = '처음 상태부터 차근차근 보여 줄게요. 잘 봐요!';
    await wait(1600);
    for (const s of M.m.fix) { if (M !== mine || M.done) return; await demoStep(s, mine); }
    if (M !== mine || M.done) return;
    $('#m-hand').style.display = 'none';
    const solved = M.drill ? M.demoSolved : M.m.win(M.st, SIM.derive(M.st));
    const how = M.m.practice ? '이렇게 해요!' : '이렇게 고쳐요!';
    $('#m-demo-say').innerHTML = (solved ? '✅ ' : '') + how + ' 이제 직접 해 볼까요?';
    if (solved) window.SND.play('success');
    $('#m-demo-end').style.display = 'flex';
  }
  function endDemo(retry) {
    if (!M || !M.demo) return;
    const z = M.zone, m = M.m, i = M.idx, cb = onEnd;
    $('#scr-mission').classList.remove('demo'); $('#m-hand').style.display = 'none';
    if (retry) { start(z, m, i, cb); M.watched = true; toast('본 대로 직접 해 봐요!'); return; }
    M.demo = false; M.gaveUp = true;
    finish(false, M.m.practice ? '시범을 봤죠? 다음엔 직접 해 봐요!' : '수리 기사님이 고치는 걸 봤죠? 다음엔 직접 해 봐요!');
  }

  /* ---------------- 인터넷 상황실 ---------------- */
  // 브라우저로 사이트를 열면 그 결과도 살펴본 것이 된다
  function netLooksAfter(a) {
    const n = M.st.net;
    if ((a === 'refresh' || a === 'site' || a === 'browserOpen') && n.browser && n.shown !== 'offline') {
      const site = SIM.SITES[n.site];
      addLook('site-' + n.site, site.name, n.shown === 'down' ? '점검 중 (안 열림)' : '잘 열림', n.shown === 'down' ? 'bad' : 'ok');
    }
  }
  // 살펴본 곳에 따라 '인터넷 길' 칸에 ✓·✕ 를 켠다
  function syncPath() {
    const box = $('#m-path');
    if (!M || !M.net) { box.innerHTML = ''; return; }
    const n = M.st.net, d = SIM.derive(M.st), L = M.looks;
    const seen = (...ks) => ks.some(k => L.has(k));
    const routerUp = n.router === 'on' && !n.routerHung;
    const visited = Object.keys(n.visited).filter(k => L.has('site-' + k));
    const nodes = [
      ['💻', '기기', seen('screen', 'net', 'os') ? (d.net === 'airplane' || !n.browser ? 'bad' : (n.shown === 'old' ? 'mid' : 'ok')) : ''],
      [n.link === 'wifi' ? '📶' : '🔗', n.link === 'wifi' ? '와이파이' : '랜선', seen('net', 'cable-lan') ? (d.net === 'no-link' || d.net === 'airplane' ? 'bad' : 'ok') : ''],
      ['📡', '공유기', seen('router') ? (n.router === 'boot' ? 'mid' : (routerUp ? 'ok' : 'bad')) : ''],
      ['🌐', '인터넷', seen('others') ? (!routerUp ? 'mid' : (n.outside ? 'ok' : 'bad')) : ''],
      ['🏫', '사이트', visited.length ? (visited.some(k => n.visited[k] === 'down') ? 'bad' : 'ok') : '']
    ];
    const mark = { ok: '✓', bad: '✕', mid: '?', '': '' };
    box.innerHTML = nodes.map(([i, t, c], k) => (k ? '<span class="ar">→</span>' : '') + `<div class="nd ${c}"><b>${i}</b>${t} ${mark[c]}</div>`).join('');
  }
  function showQuiz() {
    const q = M.m.quiz;
    M.quiz = true; M.target = null;
    closeOS();
    $('#m-quiz-q').innerHTML = q.q;
    const box = $('#m-quiz-opts'); box.innerHTML = '';
    // 보기 순서는 매번 섞는다 (자리로 답을 외우지 않게)
    const opts = q.opts.slice();
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    opts.forEach(o => {
      const b = document.createElement('button');
      b.textContent = o.t;
      b.addEventListener('click', () => {
        if (!M || M.done) return;
        if (o.ok) { $('#m-quiz').classList.remove('on'); finish(true); return; }
        if (b.classList.contains('no')) return;
        b.classList.add('no');
        M.wrong++; $('#m-wrong').textContent = '✋ ' + M.wrong;
        window.SND.play('wrong'); toast(o.no, true);
      });
      box.appendChild(b);
    });
    $('#m-quiz').classList.add('on');
  }
  function tellTeacher() {
    if (!M || M.done || !M.net || M.quiz) return;
    M.lastAct = performance.now();
    $('#t-tell').classList.remove('pulse-btn');
    if (M.target === 'tell') M.target = null;
    if (!M.m.tellOk) { window.SND.play('look'); toast('선생님: “먼저 같이 살펴볼까? 이건 너도 고칠 수 있어!”'); return; }
    if (!M.looks.has('others') && !M.looks.has('router')) { window.SND.play('look'); toast('선생님: “옆 친구도 안 되는지 먼저 봐 줄래?”'); return; }
    M.st.net.told = true; window.SND.play('click');
    toast('선생님께 알렸어요. “다른 친구들도 안 되는구나. 고마워!”');
    check();
  }

  /* ---------------- 종합 출동: 복합 사건 ---------------- */
  // 사건 수첩: 해결한 것은 ✅, 힌트로 알게 된 것은 👉, 나머지는 '아직 모르는 문제 n개'로만 보여 준다
  function caseDone() {
    const os = M.phase === 2 ? window.TRAIN.os() : null, d = SIM.derive(M.st);
    // 화면 속 일은 지금 상태로 본다 (되돌리면 다시 남은 문제). 화면 속이 정리된 뒤에는 마지막으로 본 것을 쓴다
    return M.m.steps.map((s, i) => s.sim ? (M.phase === 2 || !!s.sim(M.st, d)) : (M.deskHit[i] = os ? !!s.desk(os) : !!M.deskHit[i]));
  }
  function caseSync(force) {
    const box = $('#m-case'); if (!box || !M || !M.m.steps) return;
    const done = caseDone(), sig = done.join() + '|' + [...M.revealed].join() + '|' + M.phase;
    if (!force && sig === M.caseSig) return;
    M.caseSig = sig;
    const rows = M.m.steps.map((s, i) => done[i] ? `<div class="ok">✅ ${s.t}</div>` : M.revealed.has(i) ? `<div class="next">👉 ${s.t}</div>` : '').join('');
    const left = done.filter((v, i) => !v && !M.revealed.has(i)).length;
    box.innerHTML = `<div class="case-h">🧩 사건 수첩</div>${rows}${left ? `<div class="left">❓ 아직 모르는 문제 ${left}개</div>` : ''}`;
    const lc = $('.look-card'); lc.style.top = Math.max(300, $('#m-call').offsetTop + $('#m-call').offsetHeight + 14) + 'px';
  }
  function caseIdle() {
    M.hintLevel = Math.max(M.hintLevel, 1);
    $('#m-coach-text').innerHTML = M.phase === 2 ? '친구가 하려던 일이 뭐였죠? 화면 속에서 이어서 해 봐요.' : (M.m.idle || '어디부터 볼까요? 불빛·선·화면을 하나씩 살펴봐요.');
    $('#m-coach').classList.add('on'); window.SND.play('look');
  }
  // 힌트를 누를 때마다 지금 막힌 문제를 하나 알려 주고, 한 번 더 누르면 짚어 준다
  function caseHint() {
    const done = caseDone(), i = done.indexOf(false); if (i < 0) return;
    if (M.caseAt !== i) { M.caseAt = i; M.caseLvl = 0; }
    const st = M.m.steps[i], h = st.hints[Math.min(M.caseLvl, st.hints.length - 1)];
    M.revealed.add(i); M.hintLevel = Math.max(M.hintLevel, 1);
    $('#m-coach-text').innerHTML = h.text; $('#m-coach').classList.add('on');
    if (M.caseLvl >= 1) pointAt(h);
    M.caseLvl++;
    window.SND.play('look'); caseSync(true);
  }
  // 본체 쪽 문제를 다 고치면 화면 속으로 들어간다 (같은 출동, 같은 기다리는 마음·헛손질·별)
  function enterDesk() {
    if (!M || M.phase === 2) return;
    M.phase = 2; M.drill = true; M.net = false; M.switching = false; M.target = null; M.hold = null; M.view = 'front';
    closeOS(); $('#m-hold').style.display = 'none'; $('#m-backhelp').style.display = 'none';
    $('#t-back').classList.remove('pulse-btn', 'on'); $('#t-front').classList.add('on'); $('#t-tell').classList.remove('pulse-btn');
    const sm = $('#scr-mission'); sm.classList.add('drill'); sm.classList.remove('net', 'back'); $('#os').classList.remove('net');
    $('#m-coach').classList.remove('on');
    window.TRAIN.start(Object.assign({}, M.m, { drill: M.m.then, desk: true }), drillCtx());
    $('#m-looks-h').textContent = '🔍 살펴본 것';
    if (M.looks.size) $('#m-looks').insertAdjacentHTML('beforeend', `<div class="case-looks">${looksHtml()}</div>`);
    render(); syncPath(); caseSync(true);
    M.lastAct = performance.now();
  }

  function check() {
    if (!M || M.done || M.drill || M.quiz || M.demo) return;
    const d = SIM.derive(M.st);
    if (M.m.then) {
      if (!M.switching && M.m.win(M.st, d)) {
        M.switching = true; M.target = null;
        window.SND.play('success'); toast(M.m.thenMsg || '본체 쪽은 해결! 이제 화면 속 일을 마저 해요.');
        if (M.view !== 'front') setView('front'); else render();
        const mine = M;
        setTimeout(() => { if (M === mine && !M.done && !M.demo) enterDesk(); }, 1600);
      }
      return;
    }
    if (M.net) {
      if (!M.m.win(M.st, d)) return;
      // 고친 결과(다시 열린 화면)를 잠깐 보여 준 뒤 말 바로잡기
      M.quiz = true; M.target = null;
      window.SND.play('success'); if (!M.st.net.told) toast('해결! 이제 친구 말을 바로잡아 볼까요?');
      if (M.view !== 'front') setView('front'); else render();
      const mine = M;
      setTimeout(() => { if (M === mine && !M.done) showQuiz(); }, 1500);
      return;
    }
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
    $('#m-quiz').classList.remove('on');
    const elapsed = Math.round((performance.now() - M.t0) / 1000);
    let stars = 0;
    if (ok) {
      stars = 3;
      if (M.wrong >= 1) stars--;
      if (M.wrong >= 3) stars--;
      if (M.pointerHint) stars--;
      if ((!M.drill || M.m.then) && M.looks.size === 0) stars--; // 살펴보지 않고 바로 고치면 별 하나 덜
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
        if (!alive() || M.demo) return;
        M.lastAct = performance.now(); M.wrong++; $('#m-wrong').textContent = '✋ ' + M.wrong;
        window.SND.play('wrong'); toast(msg, true);
        if (M.m.maxWrong && M.wrong >= M.m.maxWrong) finish(false, M.m.failMsg);
      },
      tip(msg) { if (!alive()) return; M.lastAct = performance.now(); window.SND.play('look'); toast(msg); },
      touch() { if (alive()) M.lastAct = performance.now(); },
      win() { if (!alive()) return; if (M.m.steps) caseSync(); if (M.demo) { M.demoSolved = true; return; } finish(true); },
      fail(msg) { if (alive() && !M.demo) finish(false, msg); }
    };
  }

  function showHint(level, quiet) {
    const h = M.m.hints[Math.min(level, M.m.hints.length - 1)];
    M.hintLevel = Math.max(M.hintLevel, level + 1);
    $('#m-coach-text').innerHTML = h.text;
    $('#m-coach').classList.add('on');
    if (level >= 1) pointAt(h);
    if (!quiet) window.SND.play('look');
  }
  function pointAt(h) {
    M.pointerHint = true;
    if (M.drill) { window.TRAIN.point(); return; }
    M.target = h.target || null;
    $('#t-back').classList.toggle('pulse-btn', h.target === 'viewBack' && M.view !== 'back');
    $('#t-tell').classList.toggle('pulse-btn', h.target === 'tell');
    syncOS();
    if (h.target === 'screen' && M.view !== 'front') setView('front'); else render();
  }

  /* ---------------- 살펴보기 ---------------- */
  function addLook(key, name, value, tone) {
    const was = M.looks.get(key);
    M.looks.set(key, { name, value, tone });
    if (!was || was.value !== value) window.SND.play('look');
    const box = $('#m-looks');
    box.innerHTML = looksHtml();
    box.scrollTop = box.scrollHeight; // 뒤에서 보기에서는 목록이 짧으니 새로 본 것이 보이게
    syncPath();
  }
  function looksHtml() { return [...M.looks.values()].map(l => `✅ ${l.name} — <b class="${l.tone}">${l.value}</b>`).join('<br>'); }
  function lookTone(key, d, st) {
    if (key === 'pcLed') return d.pcLed === 'on' ? 'ok' : d.pcLed === 'blink' ? 'mid' : 'bad';
    if (key === 'monLed') return d.monLed === 'on' ? 'ok' : d.monLed === 'blink' ? 'mid' : 'bad';
    if (key === 'screen') return d.screen === 'desktop' ? 'ok' : (d.screen === 'boot' ? 'mid' : 'bad');
    if (key === 'tap') return st.tap ? 'ok' : 'bad';
    if (key === 'psu') return st.psu ? 'ok' : 'bad';
    if (key === 'board' || key === 'gpu') return 'ok';
    if (key === 'net') return d.net === 'ok' ? 'ok' : (d.net === 'no-internet' ? 'mid' : 'bad');
    if (key === 'router') return st.net.router === 'boot' ? 'mid' : (st.net.router === 'on' && !st.net.routerHung && st.net.outside ? 'ok' : 'bad');
    if (key === 'others') return st.net.router === 'on' && !st.net.routerHung && st.net.outside ? 'ok' : 'bad';
    if (key === 'screen' && st.net && d.screen === 'desktop') return !st.net.browser || st.net.shown === 'old' ? 'mid' : (st.net.shown === 'ok' ? 'ok' : 'bad');
    return (key === 'keyboard' ? d.keyboardOk : d.mouseOk) ? 'ok' : 'bad';
  }
  function cableLook(id) {
    const info = SIM.CABLE_INFO[id];
    const port = M.st.cables[id];
    const where = !port ? '빠져 있음' : ({
      'gpu-hdmi': '그래픽카드 HDMI', 'gpu-dp': '그래픽카드 DP', 'mb-hdmi': '메인보드 HDMI', 'pc-power': '본체 전원 구멍',
      'jack-green': '초록 구멍', 'jack-pink': '분홍 구멍', 'mb-lan': '본체 랜선 구멍에 꽂힘'
    }[port] || (port.startsWith('tap') ? '멀티탭' : port.includes('usb') ? 'USB 구멍' : port));
    return { name: info.name, value: where, tone: port ? 'ok' : 'bad' };
  }
  function showTip(e, text) {
    const tip = $('#m-tip');
    const r = $('#stage').getBoundingClientRect(), sc = r.height / 800;
    tip.textContent = text; tip.style.display = 'block';
    const x = (e.clientX - r.left) / sc, w = tip.offsetWidth;
    tip.style.left = (x + 16 + w > window.STAGE.W - 10 ? x - w - 12 : x + 16) + 'px'; tip.style.top = ((e.clientY - r.top) / sc + 14) + 'px';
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
        const h = $('#m-hold'); h.style.left = (p.x + window.STAGE.sh) + 'px'; h.style.top = (p.y - 46) + 'px';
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
      else if (id === 'psu') doAct('psu');
      else if (id === 'keyboard') doAct('wake', 'keyboard');
      else if (id === 'mouse') doAct('wake', 'mouse');
      else if (id === 'screen') openOS();
      else if (id === 'router') doAct('routerPower');
      else if (id === 'routerReset') doAct('routerReset');
    });
    s.addEventListener('pointercancel', () => { if (M) { M.hold = null; M.drag = null; $('#m-hold').style.display = 'none'; render(); } });

    // 진짜 키보드: 잠든 컴퓨터 깨우기, 크게 본 화면에서 Ctrl+S
    window.addEventListener('keydown', (e) => {
      if (!M || M.done || M.drill || !$('#scr-mission').classList.contains('on')) return;
      if (M.net && (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && (e.key === 'r' || e.key === 'R')))) {
        e.preventDefault();
        if (M.quiz) return;
        if (!M.st.net.browser) { toast('브라우저가 열려 있지 않아요.'); return; }
        doAct('refresh'); toast(e.key === 'F5' ? 'F5 — 새로고침! 🔄' : 'Ctrl+R — 새로고침! 🔄');
        return;
      }
      if ($('#os').classList.contains('on')) {
        if (e.key === 'Escape') { closeOS(); return; }
        if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); if (M.st.unsaved) { doAct('save'); toast('Ctrl+S 로 저장했어요! 👍'); } }
        return;
      }
      if (M.st.sleep && SIM.derive(M.st).keyboardOk) doAct('wake', 'keyboard');
    });

    $('#t-front').addEventListener('click', () => setView('front'));
    $('#t-back').addEventListener('click', () => { $('#t-back').classList.remove('pulse-btn'); setView('back'); });
    $('#t-hint').addEventListener('click', () => { if (!M || M.done || M.demo) return; if (M.m.steps) caseHint(); else showHint(M.hintLevel === 0 ? 0 : 1); });
    $('#t-tell').addEventListener('click', tellTeacher);
    $('#t-giveup').addEventListener('click', () => {
      if (!M || M.done) return;
      if (!isTrain(M.m) && M.m.fix) { if (!M.demo) runDemo(); return; }
      M.gaveUp = true;
      finish(false, isTrain(M.m) ? '훈련을 멈췄어요. 힌트를 보면서 다시 해 볼까요?' : '수리 기사님이 와서… 금방 고치고 가셨어요. 이번엔 직접 해 볼까요?');
    });

    // 크게 본 화면
    $('#os-close').addEventListener('click', closeOS);
    // 모니터 바깥(어두운 곳)을 눌러도 작게 보기
    $('#os').addEventListener('click', (e) => { if (M && !M.demo && e.target === e.currentTarget) closeOS(); });
    $('#os-startbtn').addEventListener('click', () => { doAct('startMenu'); });
    $('#os-power').addEventListener('click', () => $('#os-power-menu').classList.toggle('on'));
    $('#os-save').addEventListener('click', () => { if (M.st.unsaved) doAct('save'); });
    // 인터넷: 브라우저·연결 아이콘
    $('#os-reload').addEventListener('click', () => { doAct('refresh'); });
    $('#os-bclose').addEventListener('click', () => { doAct('browserClose'); });
    $('#os-tbrowser').addEventListener('click', () => { if (M.st.net.browser) return; doAct('browserOpen'); });
    $('#os-sbrowser').addEventListener('click', () => { if (!M.st.net) return; M.st.startMenu = false; doAct('browserOpen'); });
    const bri = $('#os-bricon');
    bri.addEventListener('click', () => { bri.classList.add('sel'); });
    bri.addEventListener('dblclick', () => { bri.classList.remove('sel'); doAct('browserOpen'); });
    $('#os-marks').innerHTML = Object.keys(SIM.SITES).map(k => `<button data-site="${k}">${SIM.SITES[k].icon} ${SIM.SITES[k].name}</button>`).join('');
    document.querySelectorAll('[data-site]').forEach(b => b.addEventListener('click', () => doAct('site', b.getAttribute('data-site'))));
    const ni = $('#os-neticon');
    ni.addEventListener('mouseenter', () => { if (M && M.net && !M.done) { const d = SIM.derive(M.st); addLook('net', ART.LOOK_NAME.net, ART.LOOK.net(d, M.st), lookTone('net', d, M.st)); } });
    ni.addEventListener('click', () => { $('#os-netfly').classList.toggle('on'); if (M.target === 'neticon') { M.target = null; syncOS(); } });
    $('#os-twifi').addEventListener('click', () => doAct('wifi'));
    $('#os-tair').addEventListener('click', () => doAct('airplane'));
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
    if (M.net) { addLook('screen', ART.LOOK_NAME.screen, ART.LOOK.screen(d, M.st), lookTone('screen', d, M.st)); netLooksAfter('refresh'); }
    syncOS();
  }
  function closeOS() { $('#os').classList.remove('on'); $('#os-dialog').classList.remove('on'); $('#os-power-menu').classList.remove('on'); $('#os-netfly').classList.remove('on'); if (M) { M.st.startMenu = false; render(); } }
  function syncOS() {
    if (!M) return;
    const st = M.st;
    $('#os-start').classList.toggle('on', !!st.startMenu);
    if (!st.startMenu) $('#os-power-menu').classList.remove('on');
    $('#os-doc').style.display = (st.unsaved || st.saved) && M.m.doc ? 'block' : 'none';
    if (M.net) syncNetOS();
    $('#os-doctitle').textContent = (st.unsaved ? '*' : '') + '감상문.txt — 메모장';
    $('#os-docname').textContent = st.unsaved ? '감상문*' : '감상문';
    $('#os-black').classList.toggle('on', st.shuttingDown > 0 || (!st.pcOn && st.properShutdown));
    if (st.shuttingDown > 0) setTimeout(() => { if (M && !M.st.pcOn) { closeOS(); } }, 1900);
  }

  // 크게 본 화면 속 브라우저·연결 아이콘
  function syncNetOS() {
    const n = M.st.net, d = SIM.derive(M.st), site = SIM.SITES[n.site];
    $('#os-browser').classList.toggle('on', n.browser);
    $('#os-tbrowser').classList.toggle('open', n.browser);
    $('#os-btitle').textContent = n.shown === 'offline' ? '새 탭' : site.name;
    $('#os-url').textContent = '🔒 ' + site.addr;
    document.querySelectorAll('[data-site]').forEach(b => b.classList.toggle('cur', b.getAttribute('data-site') === n.site));
    let html;
    if (n.shown === 'offline') html = `<div class="err"><div class="big">🔌</div><h3>인터넷에 연결되어 있지 않아요</h3>
      · 랜선이나 와이파이가 연결됐는지 확인해 보세요<br>· 공유기 불빛을 살펴보세요</div>`;
    else if (n.shown === 'down') html = `<div class="err"><div class="big">🚧</div><h3>${site.name}은(는) 지금 점검 중이에요</h3>
      잠시 뒤에 다시 찾아와 주세요.</div>`;
    else if (n.site === 'school') {
      const posts = ['[알림] 내일 체육복 챙겨 오기 · 어제', '[급식] 이번 주 식단표 · 2일 전', '[행사] 독서 골든벨 안내 · 3일 전'];
      html = `<div class="sitehead">🏫 하나중학교 누리집 · 알림장</div>` +
        (n.shown === 'ok' && n.newPost ? `<div class="post new">📌 ${n.newPost} · 방금 ✨</div>` : '') +
        posts.map(p => `<div class="post">${p}</div>`).join('');
    } else if (n.site === 'search') {
      html = `<div class="sitehead" style="background:#DCEBFA">🔎 찾아봐 검색</div><div class="post">🔎 오늘의 날씨 · 맑음 18℃</div><div class="post">🔎 많이 찾은 말: 과학 탐구 보고서 쓰는 법</div><div class="post">🔎 많이 찾은 말: 독서 골든벨 기출</div>`;
    } else {
      html = `<div class="sitehead" style="background:#E6F5EE">📚 꿈터 도서관</div><div class="post">📗 이번 달 새 책 12권</div><div class="post">📘 대출 기간은 2주예요</div>`;
    }
    const pg = $('#os-page');
    if (pg._html !== html) { pg.innerHTML = html; pg._html = html; }
    // 연결 아이콘과 빠른 설정
    const glyph = n.link === 'wifi' ? (d.net === 'airplane' ? '✈️' : '📶') : '🖥️';
    const badge = d.net === 'no-link' ? '<i style="background:#E85F51">×</i>' : (d.net === 'no-internet' ? '<i style="background:#F2B33D">!</i>' : '');
    $('#os-neticon').innerHTML = glyph + badge;
    $('#os-neticon').title = (ART.NET_ICON[n.link][d.net] || '').replace(/^\S+\s/, '');
    const joined = d.net === 'ok' || d.net === 'no-internet';
    $('#os-netstat').innerHTML = (n.link === 'wired' ? '<b>이더넷(랜선)</b><br>' : `<b>와이파이: ${joined ? '하나중-학생에 연결됨' : '연결 안 됨'}</b><br>`) + (ART.NET_ICON[n.link][d.net] || '');
    $('#os-togs').style.display = n.link === 'wifi' ? 'flex' : 'none';
    $('#os-twifi').classList.toggle('on', n.wifiOn);
    $('#os-tair').classList.toggle('on', n.airplane);
    // 힌트 자리 반짝임
    Object.keys(OS_TARGETS).forEach(k => document.querySelectorAll(OS_TARGETS[k]).forEach(x => x.classList.toggle('hint-glow', M.target === k)));
  }

  // 테스트·디버그용 (게임 진행에는 쓰지 않는다)
  window.__pc = { get M() { return M; }, act: doAct, derive: () => M && SIM.derive(M.st), setView, openOS, tell: tellTeacher };

  window.MISSION = { start, stop, bind, toast };
})();
