/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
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
 *  D8 본체 뒤 전원선 옆 파워 스위치가 O(꺼짐)이면 본체에 전기가 안 들어간다. I 가 켜짐이다.
 *  N1~N8 인터넷 규칙은 st.net 이 있는 출동에서만 쓴다 (design/rules.md).
 *  N1 길: 기기 → (랜선 또는 와이파이) → 공유기 → 학교 밖 인터넷(통신사) → 사이트. 한 곳만 끊겨도 안 된다.
 *  N2 와이파이는 '선 없이 공유기와 잇는 방법'일 뿐 인터넷 그 자체가 아니다. 랜선 컴퓨터에는 와이파이가 없어도 된다.
 *  N3 비행기 모드를 켜면 와이파이가 꺼진다. 비행기 모드를 끄거나, 켠 채로 와이파이만 다시 켜도 와이파이에 다시 붙는다.
 *  N4 공유기가 멈추면 와이파이는 '연결됨'인데 인터넷만 안 된다. 전원을 끄고 잠깐 기다렸다 켜면 대개 돌아온다.
 *     공유기 뒤 RESET 구멍은 설정을 모두 지우므로 누르지 않는다.
 *  N5 학교 밖 인터넷이 끊기면 모든 기기가 안 된다. 학생이 고칠 수 없으니 선생님께 알린다.
 *  N6 사이트 하나만 안 열리면 그 사이트 문제다. 다른 사이트가 열리면 내 인터넷은 멀쩡하다.
 *  N7 브라우저는 인터넷을 보는 프로그램이다. 닫아도 인터넷은 그대로다.
 *  N8 열어 둔 화면은 저절로 바뀌지 않는다. 새로고침(F5, ↻)을 해야 새 내용을 다시 받아 온다.
 *     '연결 없음' 화면은 연결이 돌아오면 브라우저가 스스로 다시 불러온다.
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
    'headset': { kind: 'jack', name: '이어폰 선', sub: '3.5mm', color: '#7FC8A9' },
    'lan': { kind: 'lan', name: '랜선', sub: '인터넷 선', color: '#E9B949' }
  };

  // 브라우저 바로가기에 있는 사이트 (이름은 지어낸 것)
  const SITES = {
    school: { name: '학교 누리집', addr: 'school.hana.kr', icon: '🏫' },
    search: { name: '찾아봐 검색', addr: 'search.hana.kr', icon: '🔎' },
    library: { name: '꿈터 도서관', addr: 'library.hana.kr', icon: '📚' }
  };
  const ROUTER_WAIT = 3000;   // 공유기를 끄고 기다릴 시간(ms) — 진짜로는 10초 남짓
  const ROUTER_BOOT = 3500;

  function create(init) {
    const st = Object.assign({
      tap: true,          // 멀티탭 스위치
      psu: true,          // 본체 뒤 파워 스위치 (I/O, D8)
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
    // 인터넷 층: st.net 이 있는 출동에서만 (없으면 다른 출동은 그대로)
    if (init && init.net) {
      st.net = Object.assign({
        link: 'wired',       // wired = 랜선 / wifi = 와이파이
        wifiOn: true, airplane: false,
        router: 'on',        // on / off / boot
        routerHung: false,   // 멈춘 공유기 (N4)
        routerT: 0,          // 꺼 둔 시간 또는 켜지는 남은 시간
        outside: true,       // 학교 밖 인터넷 (N5)
        routerOk: false,     // 이 출동에서 공유기를 만져도 되는가 (집 공유기)
        down: {},            // 안 열리는 사이트
        browser: true,       // 브라우저 창이 열려 있나 (N7)
        site: 'school', shown: null, stale: false, reloads: 0,
        otherOk: false, told: false, visited: {}
      }, init.net);
      st.net.down = Object.assign({}, init.net.down || {});
      st.net.visited = {};
      if (st.net.airplane && init.net.wifiOn === undefined) { st.net.wifiOn = false; st.net.wifiBefore = true; }
      if (st.net.link === 'wired' && st.cables.lan === undefined) st.cables.lan = 'mb-lan';
      if (st.net.stale) st.net.shown = 'old';
      else if (!st.net.shown) netLoad(st);
    }
    return st;
  }

  // 인터넷 길이 지금 어디까지 이어지나 (N1)
  function netState(st, pcRunning) {
    const n = st.net;
    if (!pcRunning) return 'pc-off';
    const routerUp = n.router === 'on';
    if (n.link === 'wifi') {
      if (!n.wifiOn) return n.airplane ? 'airplane' : 'no-link';
      if (!routerUp) return 'no-link';
    } else if (at(st, 'lan') !== 'mb-lan' || !routerUp) return 'no-link';
    if (n.routerHung || !n.outside) return 'no-internet';
    return 'ok';
  }
  // 브라우저가 지금 사이트를 불러온다 (N6, N8)
  function netLoad(st) {
    const n = st.net, d = derive(st);
    n.shown = d.net !== 'ok' ? 'offline' : (n.down[n.site] ? 'down' : 'ok');
    if (n.shown !== 'offline') n.visited[n.site] = n.shown;
    if (n.shown === 'ok' && n.site !== 'school') n.otherOk = true;
    return n.shown;
  }

  const has = (st, id) => st.cables[id] !== undefined;
  const at = (st, id) => st.cables[id] || null;

  function derive(st) {
    const pcPower = st.tap && st.psu !== false && at(st, 'pcpower') === 'pc-power';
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
    const net = st.net ? netState(st, pcRunning) : undefined;
    return { pcPower, monPower, pcRunning, monitorOn, videoKind, videoPort, signal, screen, monLed, pcLed, mouseOk: !!mouseOk, keyboardOk: !!keyboardOk, sound, net };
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
      case 'psu': // 본체 뒤 파워 스위치 (D8)
        st.psu = !st.psu;
        if (!st.psu && before.pcRunning) {
          st.pcOn = false; st.forced = true; st.sleep = false; st.startMenu = false;
          if (st.unsaved && !st.saved) st.lostWork = true;
          r.wrong = true; r.sfx = 'off'; r.msg = '켜져 있던 본체의 파워 스위치를 꺼 버렸어요!';
        } else if (st.psu) {
          if (!before.pcPower) st.pcOn = false; // 전기가 들어와도 앞 전원 버튼을 눌러야 켜진다
          r.msg = '파워 스위치를 I 로 켰어요. 이제 앞에서 본체 전원 버튼을 눌러요.';
        } else r.msg = '파워 스위치를 O 로 껐어요.';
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
      /* ---------- 인터넷 (st.net 이 있을 때만) ---------- */
      case 'routerPower': {
        const n = st.net; if (!n) break;
        if (n.router === 'boot') { r.msg = '공유기가 켜지는 중이에요. 불빛이 자리 잡을 때까지 기다려요.'; r.sfx = 'dud'; break; }
        if (n.router === 'off') {
          if (n.routerT < ROUTER_WAIT) { r.msg = '조금만 더 기다렸다 켜요. 하나, 둘, 셋…'; r.sfx = 'dud'; break; }
          n.router = 'boot'; n.routerT = ROUTER_BOOT; n.routerHung = false; r.sfx = 'boot';
          r.msg = '공유기를 다시 켰어요. 불빛이 자리 잡을 때까지 기다려요.';
          break;
        }
        // 켜져 있던 공유기를 끈다
        n.router = 'off'; n.routerT = 0; r.sfx = 'off';
        if (!n.routerOk) { r.wrong = true; r.msg = '학교 공유기를 껐어요! 다른 친구들 인터넷까지 끊겼어요. 공유기는 선생님이 관리해요.'; }
        else if (!n.routerHung) { r.wrong = true; r.msg = '잘 되던 공유기를 껐어요. 가족들 인터넷까지 끊겼어요!'; }
        else r.msg = '공유기를 껐어요. 잠깐 기다렸다가 다시 켜요.';
        break;
      }
      case 'routerReset':
        r.wrong = true; r.sfx = 'wrong';
        r.msg = 'RESET 구멍은 공유기 설정을 몽땅 지워요! 절대 누르면 안 돼요.';
        break;
      case 'wifi': {
        const n = st.net; if (!n) break;
        n.wifiOn = !n.wifiOn;
        r.msg = n.wifiOn ? '와이파이를 켰어요.' : '와이파이를 껐어요.';
        if (!n.wifiOn && before.net === 'ok') { r.wrong = true; r.msg = '잘 되던 와이파이를 껐어요.'; }
        break;
      }
      case 'airplane': {
        const n = st.net; if (!n) break;
        n.airplane = !n.airplane;
        if (n.airplane) { n.wifiBefore = n.wifiOn; n.wifiOn = false; } else n.wifiOn = n.wifiBefore !== false;
        r.msg = n.airplane ? '비행기 모드를 켰어요. 와이파이가 꺼져요.' : '비행기 모드를 껐어요. 와이파이가 다시 켜져요.';
        if (n.airplane && before.net === 'ok') { r.wrong = true; r.msg = '비행기 모드를 켜서 인터넷이 끊겼어요.'; }
        break;
      }
      case 'refresh': {
        const n = st.net; if (!n) break;
        if (!n.browser) { r.msg = '브라우저가 열려 있지 않아요.'; r.sfx = 'dud'; break; }
        n.reloads++; n.stale = false; netLoad(st);
        break;
      }
      case 'site': {
        const n = st.net; if (!n || !SITES[arg]) break;
        if (!n.browser) { n.browser = true; }
        n.site = arg; n.stale = false; netLoad(st);
        break;
      }
      case 'browserOpen': {
        const n = st.net; if (!n) break;
        if (n.browser) { r.msg = '브라우저는 이미 열려 있어요.'; break; }
        n.browser = true; n.site = 'school'; n.stale = false; netLoad(st);
        break;
      }
      case 'browserClose': {
        const n = st.net; if (!n) break;
        n.browser = false; r.msg = '브라우저를 닫았어요. 인터넷은 그대로예요.';
        break;
      }
    }
    st.log.push(a);
    return r;
  }

  function tick(st, dt) {
    if (st.net) {
      const n = st.net;
      if (n.router === 'off') n.routerT += dt;
      else if (n.router === 'boot') { n.routerT -= dt; if (n.routerT <= 0) { n.router = 'on'; n.routerT = 0; } }
      // '연결 없음' 화면은 연결이 돌아오면 브라우저가 스스로 다시 불러온다 (N8)
      if (n.browser && n.shown === 'offline' && derive(st).net === 'ok') netLoad(st);
    }
    if (st.booting > 0) st.booting = Math.max(0, st.booting - dt);
    if (st.shuttingDown > 0) {
      st.shuttingDown = Math.max(0, st.shuttingDown - dt);
      if (st.shuttingDown === 0) st.pcOn = false;
    }
  }

  window.SIM = { create, derive, act, tick, portsFor, CABLE_INFO, PORT_ACCEPTS, SITES, ROUTER_WAIT };
})();
