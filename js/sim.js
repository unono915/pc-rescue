/* 책상 위 컴퓨터 한 대의 상태와 규칙. 화면 그림과 판정은 모두 이 규칙에서 나온다.
 *
 * 규칙 출처는 design/rules.md 에 정리했다. 요약:
 *  D1 본체와 모니터는 전원이 따로다. 둘 다 멀티탭(또는 콘센트)에 전기가 와야 켤 수 있다.
 *  D2 모니터 불빛: 꺼짐 = 모니터에 전기가 없거나 꺼짐, 깜빡임 = 켜졌지만 신호 없음/절전. 색은 회사마다 다르다.
 *  D3 그래픽카드가 있는 본체는 그래픽카드 단자로 화면이 나온다. 없으면 메인보드 단자로 나온다.
 *  D4 선 모양(HDMI·DP·USB·3.5mm)이 맞는 구멍에만 꽂힌다.
 *  D5 모니터 입력 신호(HDMI/DP)가 실제로 꽂은 선과 같아야 화면이 나온다.
 *  D6 절전 모드는 키보드·마우스(또는 전원 버튼 짧게)로 깨운다. 전원 버튼을 길게 누르면 강제로 꺼진다.
 *  D7 이어폰은 초록 단자(소리 출력), 분홍 단자는 마이크(소리 입력)다.
 */
(function () {
  'use strict';

  // 포트 종류 → 받는 선 종류 (D4)
  const PORT_ACCEPTS = {
    'hdmi': 'hdmi', 'dp': 'dp', 'usb': 'usb', 'jack': 'jack', 'pc-power': 'pc-power', 'outlet': 'plug', 'lan': 'lan'
  };

  // 본체 뒤 포트 목록 (gpu 유무에 따라 활성 영상 단자가 다르다, D3)
  function portsFor(st) {
    const p = [
      { id: 'mb-usb1', kind: 'usb', area: 'mb' }, { id: 'mb-usb2', kind: 'usb', area: 'mb' },
      { id: 'mb-usb3', kind: 'usb', area: 'mb' }, { id: 'mb-usb4', kind: 'usb', area: 'mb' },
      { id: 'mb-lan', kind: 'lan', area: 'mb' },
      { id: 'mb-hdmi', kind: 'hdmi', area: 'mb' },
      { id: 'jack-green', kind: 'jack', area: 'mb', color: 'green' },
      { id: 'jack-pink', kind: 'jack', area: 'mb', color: 'pink' },
      { id: 'pc-power', kind: 'pc-power', area: 'psu' },
      // tap1 은 본체 전원선이 늘 꽂혀 있는 자리라 비워 두지 않는다
      { id: 'tap2', kind: 'outlet', area: 'tap' }, { id: 'tap3', kind: 'outlet', area: 'tap' },
      { id: 'tap4', kind: 'outlet', area: 'tap' }
    ];
    if (st.gpu) p.push({ id: 'gpu-hdmi', kind: 'hdmi', area: 'gpu' }, { id: 'gpu-dp', kind: 'dp', area: 'gpu' });
    return p;
  }

  // 선 목록: kind = 꽂는 쪽 모양
  const CABLE_INFO = {
    'hdmi': { kind: 'hdmi', name: 'HDMI 선', sub: '모니터 선', color: '#3D3A4F' },
    'dp': { kind: 'dp', name: 'DP 선', sub: '모니터 선', color: '#3D3A4F' },
    'pcpower': { kind: 'pc-power', name: '본체 전원선', sub: '멀티탭에서 옴', color: '#4A4560' },
    'monpower': { kind: 'plug', name: '모니터 전원선', sub: '플러그', color: '#4A4560' },
    'mouse': { kind: 'usb', name: '마우스 선', sub: 'USB', color: '#9C92B5' },
    'keyboard': { kind: 'usb', name: '키보드 선', sub: 'USB', color: '#9C92B5' },
    'headset': { kind: 'jack', name: '이어폰 선', sub: '3.5mm', color: '#7FC8A9' }
  };

  function create(init) {
    const st = Object.assign({
      tap: true,          // 멀티탭 스위치
      gpu: true,          // 그래픽카드 있음
      pcOn: true,         // 본체 켜짐(전기 있을 때)
      sleep: false,       // 절전 중
      monOn: true,        // 모니터 전원 버튼 상태
      monInput: 'hdmi',   // 모니터 입력 신호
      booting: 0,         // 부팅 남은 시간(ms)
      shuttingDown: 0,
      unsaved: false,     // 저장 안 한 문서
      saved: false,
      lostWork: false,
      properShutdown: false,
      forced: false,
      cables: {},         // cableId → portId | null
      startMenu: false,
      log: []
    }, init || {});
    // 기본 연결
    const def = { hdmi: st.gpu ? 'gpu-hdmi' : 'mb-hdmi', pcpower: 'pc-power', monpower: 'tap2', mouse: 'mb-usb1', keyboard: 'mb-usb2' };
    st.cables = Object.assign(def, init && init.cables || {});
    return st;
  }

  const has = (st, id) => st.cables[id] !== undefined;
  const at = (st, id) => st.cables[id] || null;

  function derive(st) {
    const pcPower = st.tap && at(st, 'pcpower') === 'pc-power';
    const monPower = st.tap && !!(at(st, 'monpower') && at(st, 'monpower').startsWith('tap'));
    const pcRunning = pcPower && st.pcOn;
    const monitorOn = monPower && st.monOn;
    // 영상 연결 (D3, D5)
    let videoKind = null, videoPort = null;
    for (const c of ['hdmi', 'dp']) {
      if (!has(st, c) || !at(st, c)) continue;
      const port = at(st, c);
      const live = st.gpu ? port.startsWith('gpu-') : port.startsWith('mb-');
      if (live) { videoKind = c; videoPort = port; }
    }
    const signal = pcRunning && !st.sleep && st.booting <= 0 && videoKind !== null && st.monInput === videoKind;
    let screen;
    if (!monitorOn) screen = 'off';
    else if (pcRunning && st.booting > 0 && videoKind && st.monInput === videoKind) screen = 'boot';
    else if (pcRunning && st.shuttingDown > 0 && videoKind && st.monInput === videoKind) screen = 'shutdown';
    else if (!signal) screen = 'nosignal';
    else screen = 'desktop';
    const monLed = !monitorOn ? 'off' : (screen === 'nosignal' ? 'blink' : 'on');
    const pcLed = !pcRunning ? 'off' : (st.sleep ? 'blink' : 'on');
    const mouseOk = at(st, 'mouse') && at(st, 'mouse').includes('usb');
    const keyboardOk = at(st, 'keyboard') && at(st, 'keyboard').includes('usb');
    const sound = has(st, 'headset') ? (at(st, 'headset') === 'jack-green' ? 'ok' : (at(st, 'headset') === 'jack-pink' ? 'mic' : 'none')) : 'ok';
    return { pcPower, monPower, pcRunning, monitorOn, videoKind, videoPort, signal, screen, monLed, pcLed, mouseOk: !!mouseOk, keyboardOk: !!keyboardOk, sound };
  }

  // 결과 메시지 {ok, wrong, msg}
  function act(st, a, arg) {
    const before = derive(st);
    const r = { wrong: false, msg: null, sfx: 'click' };
    switch (a) {
      case 'monPower':
        if (!before.monPower) { r.msg = '딸깍… 반응이 없어요. 모니터에 전기가 오나요?'; r.sfx = 'dud'; break; }
        st.monOn = !st.monOn;
        if (!st.monOn && before.screen === 'desktop') { r.wrong = true; r.msg = '앗, 잘 나오던 모니터를 껐어요.'; }
        break;
      case 'monInput':
        if (!before.monitorOn) { r.msg = '모니터가 꺼져 있어서 메뉴가 안 떠요.'; r.sfx = 'dud'; break; }
        st.monInput = st.monInput === 'hdmi' ? 'dp' : 'hdmi';
        r.msg = '입력 신호: ' + st.monInput.toUpperCase();
        break;
      case 'pcPowerShort':
        if (!before.pcPower) { r.msg = '딸깍… 본체가 조용해요. 본체에 전기가 오나요?'; r.sfx = 'dud'; break; }
        if (!st.pcOn) { st.pcOn = true; st.booting = 2600; st.sleep = false; st.properShutdown = false; r.sfx = 'boot'; break; }
        if (st.sleep) { st.sleep = false; r.msg = '절전 모드에서 깨어났어요.'; break; }
        r.msg = '이미 켜져 있어요. (짧게 누르면 아무 일도 없어요)';
        break;
      case 'pcPowerLong':
        if (!before.pcRunning) { r.msg = '이미 꺼져 있어요.'; r.sfx = 'dud'; break; }
        st.pcOn = false; st.sleep = false; st.booting = 0; st.forced = true; st.startMenu = false;
        if (st.unsaved && !st.saved) st.lostWork = true;
        r.wrong = true; r.sfx = 'off';
        r.msg = '강제 종료! 저장 안 한 작업이 날아갈 수 있어요. 길게 누르기는 정말 멈췄을 때만!';
        break;
      case 'tap':
        st.tap = !st.tap;
        if (!st.tap && before.pcRunning) {
          st.pcOn = false; st.forced = true; st.sleep = false; st.startMenu = false;
          if (st.unsaved && !st.saved) st.lostWork = true;
          r.wrong = true; r.sfx = 'off'; r.msg = '켜져 있던 본체 전기가 갑자기 끊겼어요!';
        }
        if (st.tap) {
          // 전기가 돌아오면 본체는 꺼진 채로 기다리고, 모니터는 마지막 상태를 기억한다
          if (!before.pcPower) st.pcOn = false;
        }
        break;
      case 'wake': // 키보드·마우스 (D6)
        if (arg === 'keyboard' && !before.keyboardOk) { r.msg = '키보드를 눌러도 반응이 없어요. 선이 빠졌나?'; r.sfx = 'dud'; break; }
        if (arg === 'mouse' && !before.mouseOk) { r.msg = '마우스를 움직여도 반응이 없어요. 선이 빠졌나?'; r.sfx = 'dud'; break; }
        if (before.pcRunning && st.sleep) { st.sleep = false; r.msg = '절전 모드에서 깨어났어요.'; }
        break;
      case 'plug': { // arg = {cable, port}
        const info = CABLE_INFO[arg.cable];
        const port = portsFor(st).find(p => p.id === arg.port);
        if (!port || PORT_ACCEPTS[port.kind] !== info.kind) { r.msg = '모양이 안 맞아서 안 들어가요.'; r.sfx = 'dud'; r.reject = true; break; }
        const busy = Object.keys(st.cables).find(c => st.cables[c] === arg.port && c !== arg.cable);
        if (busy) { r.msg = '그 구멍은 이미 쓰고 있어요.'; r.sfx = 'dud'; r.reject = true; break; }
        st.cables[arg.cable] = arg.port; r.sfx = 'plug';
        if (arg.cable === 'pcpower' && st.tap) st.pcOn = false; // 전원선을 꽂아도 본체는 버튼을 눌러야 켜진다
        break;
      }
      case 'unplug': {
        const was = st.cables[arg.cable];
        st.cables[arg.cable] = null; r.sfx = 'unplug';
        if (arg.cable === 'pcpower' && before.pcRunning) {
          st.pcOn = false; st.forced = true; st.startMenu = false;
          if (st.unsaved && !st.saved) st.lostWork = true;
          r.wrong = true; r.msg = '켜져 있는 본체의 전원선을 뽑았어요!';
        } else if (was && arg.goodPort === was) {
          r.wrong = true; r.msg = '제대로 꽂혀 있던 선을 뽑았어요.';
        }
        break;
      }
      case 'startMenu':
        st.startMenu = !st.startMenu; break;
      case 'save':
        st.saved = true; st.unsaved = false; r.msg = '저장했어요.'; break;
      case 'shutdown':
        st.startMenu = false;
        st.shuttingDown = 1800; st.properShutdown = true; r.sfx = 'off';
        break;
      case 'shutdownNoSave':
        st.startMenu = false; st.lostWork = true; r.wrong = true;
        st.shuttingDown = 1800; st.properShutdown = true; r.sfx = 'off';
        r.msg = '저장하지 않고 껐어요. 방금 쓴 내용이 사라졌어요…';
        break;
      case 'sleepMenu':
        st.startMenu = false; st.sleep = true; r.msg = '절전 모드로 들어갔어요.'; break;
      case 'restart':
        st.startMenu = false; st.booting = 3200; r.msg = '다시 시작하는 중…'; break;
    }
    st.log.push(a);
    return r;
  }

  function tick(st, dt) {
    if (st.booting > 0) st.booting = Math.max(0, st.booting - dt);
    if (st.shuttingDown > 0) {
      st.shuttingDown = Math.max(0, st.shuttingDown - dt);
      if (st.shuttingDown === 0) st.pcOn = false;
    }
  }

  window.SIM = { create, derive, act, tick, portsFor, CABLE_INFO, PORT_ACCEPTS };
})();
