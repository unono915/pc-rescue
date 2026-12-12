/* © 2026 yoonhojiji · 그림(무엇을 어떻게 그리는지)과 화면 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) · 그림 도우미 iso.js 는 MIT */
/* 출동 현장 그림: 앞에서 보기(책상) / 뒤에서 보기(본체 뒤판). 상태(st, d)만 보고 다시 그린다.
 * 누를 수 있는 것에는 data-hot, 살펴볼 수 있는 것에는 data-look 을 붙인다. */
(function () {
  'use strict';
  const { P, el, poly, g, box, shade, U, shadow, island, person, C, S } = window.ISO;

  // 아이소 면 위에 평평하게 그리기: y가 일정한 면(앞-왼쪽 면). u는 x 방향, v는 아래 방향(-z).
  function faceY(parent, o, x0, y, z0) {
    const t = P(o, x0, y, z0);
    return g(parent, { transform: `matrix(${C * o.k} ${S * o.k} 0 ${o.k} ${t[0]} ${t[1]})` });
  }

  // 인터넷 출동의 화면·아이콘·공유기 이야기 (규칙 N1~N8, sim.js)
  function netScreen(st) {
    const n = st.net, site = window.SIM.SITES[n.site];
    if (!n.browser) return '바탕화면 (브라우저 창 없음)';
    return ({ offline: '“인터넷에 연결되어 있지 않아요” 화면', down: `${site.name} “점검 중” 화면`,
      ok: `${site.name} 잘 보임`, old: `${site.name} (10분 전에 열어 둔 화면)` })[n.shown];
  }
  const NET_ICON = {
    wired: { ok: '🖥️ 랜선 연결됨 · 인터넷 됨', 'no-link': '🖥️✕ 랜선 연결 안 됨', 'no-internet': '🖥️⚠ 랜선은 연결됨 · 인터넷 없음' },
    wifi: { ok: '📶 와이파이 연결됨 · 인터넷 됨', 'no-link': '📶✕ 와이파이 연결 안 됨', 'no-internet': '📶⚠ 와이파이는 연결됨 · 인터넷 없음', airplane: '✈️ 비행기 모드 켜짐' }
  };
  function routerLook(st) {
    const n = st.net;
    if (n.router === 'off') return '불빛이 모두 꺼짐 (전원 꺼짐)';
    if (n.router === 'boot') return '불빛이 깜빡이며 켜지는 중';
    if (n.routerHung || !n.outside) return '전원 불빛은 켜짐 · 인터넷 불빛만 평소와 다름(꺼짐)';
    return '전원·인터넷·와이파이 불빛 모두 평소대로 켜짐';
  }
  const othersOk = (st) => st.net.router === 'on' && !st.net.routerHung && st.net.outside;

  const LOOK = {
    pcLed: d => ({ 'off': '꺼짐', 'on': '켜짐', 'blink': '깜빡임 (잠든 상태)' })[d.pcLed],
    monLed: d => ({ 'off': '꺼짐', 'on': '켜짐', 'blink': '깜빡임' })[d.monLed],
    screen: (d, st) => d.screen === 'desktop' && st && st.net ? netScreen(st) : ({ off: '아무것도 없음', nosignal: '“신호 없음”', boot: '켜지는 중', desktop: '바탕화면', shutdown: '끄는 중' })[d.screen],
    net: (d, st) => (NET_ICON[st.net.link][d.net] || '아이콘 없음'),
    router: (d, st) => routerLook(st),
    others: (d, st) => othersOk(st) ? '인터넷 잘 됨' : '인터넷 안 됨 (나만 그런 게 아님)',
    tap: (d, st) => st.tap ? '스위치 켜짐' : '스위치 꺼짐',
    psu: (d, st) => st.psu ? 'I (켜짐)' : 'O (꺼짐)',
    board: () => '본체 속 가장 큰 판 (부품이 다 여기 꽂힘)',
    gpu: (d, st) => st.gpu ? '있음 (화면 그림 담당)' : '없음 (빈 칸 덮개)',
    keyboard: d => d.keyboardOk ? '연결됨' : '반응 없음',
    mouse: d => d.mouseOk ? '연결됨' : '반응 없음'
  };
  const LOOK_NAME = { pcLed: '본체 불빛', monLed: '모니터 불빛', screen: '화면', tap: '멀티탭', psu: '본체 파워 스위치', board: '메인보드', gpu: '그래픽카드', keyboard: '키보드', mouse: '마우스',
    net: '연결 아이콘', router: '공유기 불빛', others: '옆 사람 기기' };

  /* ---------------- 인터넷 출동: 작은 화면 속 브라우저와 연결 아이콘 ---------------- */
  function netScreenContent(gr, st, d, svg) {
    const W = 27, H = 16, n = st.net;
    el(gr, 'rect', { x: 0, y: 0, width: W, height: H, fill: U(svg, 'scr') });
    [['#FFC4BC', '내 PC'], ['#BFE6D6', '휴지통'], ['#BCD9F2', '브라우저']].forEach(([c, t], i) => {
      el(gr, 'rect', { x: 1.2, y: 1 + i * 3.6, width: 2.2, height: 2, rx: 0.3, fill: c });
      el(gr, 'text', { x: 2.3, y: 3.8 + i * 3.6, 'font-size': 0.62, 'text-anchor': 'middle', fill: '#4A4560' }, t);
    });
    if (n.browser) {
      el(gr, 'rect', { x: 5, y: 0.8, width: 20.6, height: 13, rx: 0.4, fill: '#FFFFFF' });
      el(gr, 'rect', { x: 5, y: 0.8, width: 20.6, height: 1.6, rx: 0.4, fill: '#ECE6FA' });
      el(gr, 'rect', { x: 7.6, y: 1.15, width: 12, height: 0.9, rx: 0.45, fill: '#FFFFFF' });
      const cx = 15.3;
      if (n.shown === 'offline') {
        el(gr, 'rect', { x: 5.2, y: 2.4, width: 20.2, height: 11.2, fill: '#F3F1F6' });
        el(gr, 'text', { x: cx, y: 7.4, 'font-size': 2.6, 'text-anchor': 'middle' }, '🔌');
        el(gr, 'text', { x: cx, y: 10, 'font-size': 0.95, 'text-anchor': 'middle', fill: '#6E6A82' }, '인터넷에 연결되어 있지 않아요');
      } else if (n.shown === 'down') {
        el(gr, 'text', { x: cx, y: 7.4, 'font-size': 2.6, 'text-anchor': 'middle' }, '🚧');
        el(gr, 'text', { x: cx, y: 10, 'font-size': 0.95, 'text-anchor': 'middle', fill: '#6E6A82' }, '지금은 점검 중이에요');
      } else {
        el(gr, 'rect', { x: 6, y: 3.2, width: 18.6, height: 2.2, rx: 0.3, fill: '#FFD9CF' });
        for (let i = 0; i < 4; i++) el(gr, 'rect', { x: 6, y: 6.2 + i * 1.7, width: i === 3 ? 10 : 18.6, height: 1, rx: 0.3, fill: '#EEEAF5' });
      }
    }
    el(gr, 'rect', { x: 0, y: H - 1.6, width: W, height: 1.6, fill: '#FFFFFF', opacity: 0.88 });
    el(gr, 'circle', { cx: 1.2, cy: H - 0.8, r: 0.55, fill: '#FF7A6B' });
    el(gr, 'rect', { x: 2.4, y: H - 1.3, width: 1, height: 1, rx: 0.2, fill: '#BCD9F2' });
    // 연결 아이콘 (살펴보기)
    const ig = g(gr, { 'data-look': 'net' });
    el(ig, 'rect', { x: W - 7.8, y: H - 2.2, width: 4.2, height: 2.2, rx: 0.3, fill: '#FFFFFF' });
    const glyph = n.link === 'wifi' ? (d.net === 'airplane' ? '✈' : '📶') : '🖥';
    el(ig, 'text', { x: W - 6.6, y: H - 0.42, 'font-size': 1.0, 'text-anchor': 'middle' }, glyph);
    if (d.net !== 'ok' && d.net !== 'airplane') {
      el(ig, 'circle', { cx: W - 5.6, cy: H - 1.05, r: 0.45, fill: d.net === 'no-internet' ? '#F2B33D' : '#E85F51' });
      el(ig, 'text', { x: W - 5.6, y: H - 0.78, 'font-size': 0.62, 'text-anchor': 'middle', fill: '#fff', 'font-weight': 700 }, d.net === 'no-internet' ? '!' : '×');
    }
    el(gr, 'text', { x: W - 0.6, y: H - 0.45, 'font-size': 0.75, 'text-anchor': 'end', fill: '#4A4560' }, '3:20');
  }

  /* ---------------- 인터넷 출동: 책상 위 공유기 ---------------- */
  function drawRouter(svg, o, st) {
    const n = st.net;
    const lookG = g(svg, { 'data-look': 'router' });
    // 와이파이 전파 (켜져 있을 때)
    const top = P(o, 51.5, 4.5, 34);
    if (n.router === 'on') for (let i = 0; i < 3; i++) el(lookG, 'path', { d: `M${top[0] - 10 - i * 7} ${top[1] - 48 - i * 5} q${10 + i * 7} ${-8 - i * 3} ${20 + i * 14} 0`, stroke: '#9FD8BE', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round', opacity: 0.9 - i * 0.2 });
    box(lookG, o, 45.5, 1, 33.4, 1, 1, 9, '#E3DFEE'); box(lookG, o, 57, 1, 33.4, 1, 1, 9, '#E3DFEE');
    box(lookG, o, 44, 0, 30, 15, 9, 3.4, '#FFFFFF', { left: '#ECE8F2', right: '#D8D2E3' });
    // 앞면 불빛: 전원 · 인터넷 · 와이파이 (색은 회사마다 다르다 — 켜짐/꺼짐/깜빡임만 본다)
    const lit = {
      power: n.router !== 'off' ? (n.router === 'boot' ? 'blink' : 'on') : 'off',
      net: n.router === 'boot' ? 'blink' : (n.router === 'on' && !n.routerHung && n.outside ? 'on' : 'off'),
      wifi: n.router === 'boot' ? 'blink' : (n.router === 'on' ? 'on' : 'off')
    };
    ['power', 'net', 'wifi'].forEach((k, i) => {
      const p = P(o, 47 + i * 4.2, 9, 31.9);
      el(lookG, 'circle', { cx: p[0], cy: p[1], r: 4.2, fill: lit[k] === 'off' ? '#C9C3D9' : '#4CD69A', stroke: '#fff', 'stroke-width': 1, class: lit[k] === 'blink' ? 'blink' : null });
      el(lookG, 'text', { x: p[0], y: p[1] + 17, 'font-size': 10, 'text-anchor': 'middle' }, ['⏻', '🌐', '📶'][i]);
    });
    const c = P(o, 51.5, 4.5, 31.6);
    el(lookG, 'circle', { cx: c[0], cy: c[1], r: 44, fill: 'transparent' });
    el(lookG, 'text', { x: c[0] + 44, y: c[1] - 30, 'font-size': 15, 'text-anchor': 'start', fill: '#8B84A3', 'font-family': 'Jua, sans-serif' }, '공유기');
    // 전원 버튼 (윗면) / RESET 구멍 (오른쪽 면)
    const pb = P(o, 55, 3, 33.4);
    const pG = g(lookG, { 'data-hot': 'router', class: 'hot' });
    el(pG, 'ellipse', { cx: pb[0], cy: pb[1], rx: 8, ry: 4.8, fill: n.router === 'off' ? '#B9B2C8' : '#FF7A6B', stroke: '#fff', 'stroke-width': 1.2 });
    el(pG, 'circle', { cx: pb[0], cy: pb[1], r: 13, fill: 'transparent' });
    const rp = P(o, 59, 4, 31.6);
    const rG = g(lookG, { 'data-hot': 'routerReset', class: 'hot' });
    el(rG, 'circle', { cx: rp[0], cy: rp[1], r: 1.8, fill: '#4A4560' });
    el(rG, 'text', { x: rp[0] + 4, y: rp[1] + 3, 'font-size': 8, fill: '#8B84A3' }, 'RESET');
    el(rG, 'circle', { cx: rp[0] + 6, cy: rp[1], r: 9, fill: 'transparent' });
    if (n.router === 'off') {
      const t = Math.min(window.SIM.ROUTER_WAIT, n.routerT);
      const left = Math.ceil((window.SIM.ROUTER_WAIT - t) / 1000);
      el(svg, 'text', { x: pb[0] + 30, y: pb[1] + 34, 'font-size': 14, fill: left > 0 ? '#8B84A3' : '#3FA57A', 'font-family': 'Jua, sans-serif' }, left > 0 ? `기다리는 중… ${left}` : '이제 켜도 돼요!');
    }
    return { router: pb, routerReset: rp };
  }

  /* ---------------- 모니터 화면 내용 ---------------- */
  function screenContent(gr, st, d, svg) {
    const W = 27, H = 16;
    if (st.net && d.screen === 'desktop') return netScreenContent(gr, st, d, svg);
    const bg = { off: '#36334A', nosignal: '#2E2B40', boot: '#2E2B40', shutdown: '#3B4A7A', desktop: null }[d.screen];
    if (bg) el(gr, 'rect', { x: 0, y: 0, width: W, height: H, fill: bg });
    if (d.screen === 'off') {
      poly(gr, [[3, 1.5], [9, 1.5], [5, 6]], '#4A4762', { opacity: 0.5 });
    } else if (d.screen === 'nosignal') {
      el(gr, 'rect', { x: 7.5, y: 6, width: 12, height: 4, rx: 0.6, fill: '#46425E', stroke: '#8D86A8', 'stroke-width': 0.15 });
      el(gr, 'text', { x: 13.5, y: 8.7, 'font-size': 1.7, 'text-anchor': 'middle', fill: '#E9E4F7', 'font-family': 'Jua, sans-serif' }, '신호 없음');
      el(gr, 'text', { x: 13.5, y: 12, 'font-size': 1.0, 'text-anchor': 'middle', fill: '#9C95B8' }, '입력: ' + st.monInput.toUpperCase());
    } else if (d.screen === 'boot' || d.screen === 'shutdown') {
      for (let i = 0; i < 4; i++) el(gr, 'rect', { x: 11.4 + (i % 2) * 2.2, y: 4.6 + (i >> 1) * 2.2, width: 2, height: 2, rx: 0.3, fill: ['#FF9A8E', '#9FD8BE', '#9CC8F0', '#F8E3A3'][i] });
      el(gr, 'circle', { cx: 13.5, cy: 11.4, r: 1, fill: 'none', stroke: '#fff', 'stroke-width': 0.3, 'stroke-dasharray': '1.5 1', class: 'spin' });
      el(gr, 'text', { x: 13.5, y: 14.2, 'font-size': 1, 'text-anchor': 'middle', fill: '#DCD6F0' }, d.screen === 'boot' ? '켜는 중…' : '끄는 중…');
    } else if (d.screen === 'desktop') {
      el(gr, 'rect', { x: 0, y: 0, width: W, height: H, fill: U(svg, 'scr') });
      el(gr, 'circle', { cx: 21, cy: 4.5, r: 3.2, fill: '#FFD6CF', opacity: 0.8 });
      const icons = [['#FFC4BC', '내 PC'], ['#BFE6D6', '휴지통'], ['#F8E3A3', st.unsaved ? '감상문*' : '감상문']];
      icons.forEach(([c, t], i) => {
        el(gr, 'rect', { x: 1.2, y: 1 + i * 3.6, width: 2.2, height: 2, rx: 0.3, fill: c });
        el(gr, 'text', { x: 2.3, y: 3.8 + i * 3.6, 'font-size': 0.62, 'text-anchor': 'middle', fill: '#4A4560' }, t);
      });
      el(gr, 'rect', { x: 0, y: H - 1.6, width: W, height: 1.6, fill: '#FFFFFF', opacity: 0.85 });
      el(gr, 'circle', { cx: 1.2, cy: H - 0.8, r: 0.55, fill: '#FF7A6B' });
      el(gr, 'text', { x: W - 0.6, y: H - 0.45, 'font-size': 0.75, 'text-anchor': 'end', fill: '#4A4560' }, (d.sound === 'mic' ? '🔇 ' : '🔊 ') + '3:20');
      if (st.cables.headset !== undefined) { // 영상 재생 창
        el(gr, 'rect', { x: 8, y: 3, width: 13, height: 8, rx: 0.4, fill: '#FFFFFF' });
        el(gr, 'rect', { x: 8.6, y: 4, width: 11.8, height: 5.6, rx: 0.3, fill: '#D8CEF2' });
        poly(gr, [[13.6, 5.4], [13.6, 8.2], [16, 6.8]], '#FF7A6B');
        if (d.sound === 'ok') for (let i = 0; i < 3; i++) el(gr, 'path', { d: `M${21.6 + i * 0.7} ${5.4 - i * 0.4} q1 ${1.4 + i * 0.4} 0 ${2.8 + i * 0.8}`, stroke: '#7FC8A9', 'stroke-width': 0.25, fill: 'none' });
      }
      if (!d.mouseOk || !d.keyboardOk) {
        el(gr, 'rect', { x: 6, y: 11.2, width: 15, height: 2.2, rx: 0.5, fill: '#FFF1EE' });
        el(gr, 'text', { x: 13.5, y: 12.6, 'font-size': 0.85, 'text-anchor': 'middle', fill: '#E85F51' }, (!d.mouseOk && !d.keyboardOk) ? '마우스·키보드가 연결되지 않았어요' : (!d.mouseOk ? '마우스가 연결되지 않았어요' : '키보드가 연결되지 않았어요'));
      } else {
        // 마우스 포인터
        el(gr, 'path', { d: 'M15 9 l0 2.4 l0.6 -0.55 l0.5 1 l0.4 -0.2 l-0.5 -1 l0.85 0 z', fill: '#fff', stroke: '#3D3A4F', 'stroke-width': 0.12 });
      }
    }
  }

  /* ---------------- 앞에서 보기 ---------------- */
  function drawFront(svg, st, d, opt) {
    opt = opt || {};
    const o = opt.o || (opt.ox ? { ox: opt.ox, oy: 440, k: 5.4 } : { ox: 740, oy: 468, k: 6.3 });
    if (!opt.bare) island(svg, o, -14, -14, 96, 78);
    // 바닥 무늬
    if (!opt.bare) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0)
      poly(svg, [P(o, -14 + i * 24, -14 + j * 26, 0), P(o, 10 + i * 24, -14 + j * 26, 0), P(o, 10 + i * 24, 12 + j * 26, 0), P(o, -14 + i * 24, 12 + j * 26, 0)], '#EFE7DC');
    const x = 0, y = 0;
    shadow(svg, o, x, y, 60, 34, 40);
    // 멀티탭 (바닥, 앞쪽 왼편)
    const tapG = g(opt.bare ? g(svg, { display: 'none' }) : svg, { 'data-hot': 'tap', 'data-look': 'tap', class: 'hot' });
    box(tapG, o, 2, 44, 0, 26, 6, 2.6, '#FFFFFF', { left: '#ECE8F2', right: '#D8D2E3' });
    for (let i = 0; i < 3; i++) { const p = P(o, 6 + i * 6, 47, 2.6); el(tapG, 'ellipse', { cx: p[0], cy: p[1], rx: 6, ry: 3.4, fill: '#E2DCEB' }); }
    const sw = P(o, 24.5, 47, 2.6);
    el(tapG, 'rect', { x: sw[0] - 8, y: sw[1] - 6, width: 16, height: 11, rx: 3, fill: st.tap ? '#FF7A6B' : '#B9B2C8' });
    if (st.tap) el(tapG, 'circle', { cx: sw[0], cy: sw[1] - 1, r: 2.4, fill: '#FFE3DF' });
    el(tapG, 'circle', { cx: sw[0], cy: sw[1], r: 26, fill: 'transparent' });
    // 멀티탭에서 책상 뒤로 가는 선
    const tp = P(o, 6, 47, 2.6), tp2 = P(o, 12, 47, 2.6);
    if (st.cables.pcpower && !opt.bare) el(svg, 'path', { d: `M${tp[0]} ${tp[1]} C ${tp[0] + 40} ${tp[1] - 60}, ${tp[0] + 160} ${tp[1] - 50}, ${tp[0] + 210} ${tp[1] - 110}`, stroke: '#4A4560', 'stroke-width': 3, fill: 'none', opacity: 0.55 });
    if (st.cables.monpower && !opt.bare) el(svg, 'path', { d: `M${tp2[0]} ${tp2[1]} C ${tp2[0] + 20} ${tp2[1] - 90}, ${tp2[0] + 60} ${tp2[1] - 140}, ${tp2[0] + 100} ${tp2[1] - 190}`, stroke: '#4A4560', 'stroke-width': 3, fill: 'none', opacity: 0.55 });
    // 책상 다리 + 상판
    [[2, 2], [55, 2], [2, 29], [55, 29]].forEach(([a, b]) => box(svg, o, x + a, y + b, 0, 3, 3, 26, '#C9BBA9'));
    box(svg, o, x, y, 26, 60, 34, 4, '#F7E7C8', { left: '#EBD6AF', right: '#DCC59B' });
    // 본체 (바닥 오른쪽) — 오른쪽 면이 앞면
    box(svg, o, x + 44, y + 6, 0, 13, 22, 24, '#E9E6F2', { left: '#D9D4E8', right: '#C6C0DA' });
    // 본체 전원 버튼 + 불빛
    const pb = P(o, x + 57, y + 13, 18);
    const pG = g(svg, { 'data-hot': 'pcPower', 'data-look': 'pcLed', class: 'hot' });
    el(pG, 'circle', { cx: pb[0], cy: pb[1], r: 9, fill: '#F6F4FB', stroke: '#A9A1C2', 'stroke-width': 2 });
    el(pG, 'path', { d: `M${pb[0]} ${pb[1] - 5} v4 M${pb[0] - 3.4} ${pb[1] - 2.6} a4.6 4.6 0 1 0 6.8 0`, stroke: '#7E76A0', 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round' });
    const pl = P(o, x + 57, y + 19, 18.6);
    el(pG, 'circle', { cx: pl[0], cy: pl[1], r: 3.6, fill: d.pcLed === 'off' ? '#B8B2C8' : '#4CD69A', class: d.pcLed === 'blink' ? 'blink' : null });
    el(pG, 'circle', { cx: (pb[0] + pl[0]) / 2, cy: (pb[1] + pl[1]) / 2, r: 30, fill: 'transparent' });
    // 키보드 / 마우스
    const kG = g(svg, { 'data-hot': 'keyboard', 'data-look': 'keyboard', class: 'hot' });
    box(kG, o, x + 14, y + 20, 30, 22, 8, 1.4, '#FFFFFF', { left: '#E7E2EF', right: '#D6D0E2' });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const p = P(o, x + 15.5 + c * 2.2, y + 21.4 + r * 2.2, 31.5); el(kG, 'rect', { x: p[0] - 3, y: p[1] - 1.6, width: 6, height: 3.2, rx: 1, fill: '#EEEAF5' }); }
    const mG = g(svg, { 'data-hot': 'mouse', 'data-look': 'mouse', class: 'hot' });
    box(mG, o, x + 40, y + 22, 30, 3.4, 5, 1.6, '#FFFFFF', { left: '#E7E2EF', right: '#D6D0E2' });
    // 모니터 받침 + 몸통
    box(svg, o, x + 20, y + 6, 30, 14, 8, 1.4, '#D9D4E8');
    box(svg, o, x + 26, y + 9, 31.4, 2.4, 2.4, 7, '#CFC8E0');
    box(svg, o, x + 12, y + 8, 38, 30, 3, 19, '#F3F1F8', { left: '#5A5670', right: '#DAD5E8' });
    // 화면
    const scrG = g(svg, { 'data-hot': 'screen', 'data-look': 'screen', class: 'hot' });
    const sf = faceY(scrG, o, x + 13.5, y + 11, 55.5);
    screenContent(sf, st, d, svg);
    // 화면 빛
    if (d.screen === 'desktop') { const c = P(o, x + 27, y + 11, 47); const gl = el(svg, 'ellipse', { cx: c[0], cy: c[1], rx: 170, ry: 100, fill: '#CDEBFF', opacity: 0.45, filter: U(svg, 'glow') }); svg.insertBefore(gl, svg.querySelector('g')); }
    // 모니터 버튼 받침 (화면 오른쪽 아래에 붙은 작은 판): 입력 / 전원 + 불빛
    box(svg, o, x + 31, y + 9.4, 35.2, 11, 2.2, 2.8, '#ECE8F4', { left: '#F7F5FB', right: '#D6D0E2' });
    const ib = P(o, x + 33.6, y + 11.6, 36.6);
    const iG = g(svg, { 'data-hot': 'monInput', class: 'hot' });
    el(iG, 'rect', { x: ib[0] - 11, y: ib[1] - 6, width: 22, height: 12, rx: 6, fill: '#FFFFFF', stroke: '#A9A1C2', 'stroke-width': 1.4 });
    el(iG, 'text', { x: ib[0], y: ib[1] + 3.6, 'font-size': 9, 'text-anchor': 'middle', fill: '#6E6A82', 'font-family': 'Jua, sans-serif' }, '입력');
    el(iG, 'circle', { cx: ib[0], cy: ib[1], r: 17, fill: 'transparent' });
    const mb = P(o, x + 38.2, y + 11.6, 36.6);
    const mG2 = g(svg, { 'data-hot': 'monPower', 'data-look': 'monLed', class: 'hot' });
    el(mG2, 'circle', { cx: mb[0], cy: mb[1], r: 8, fill: '#FFFFFF', stroke: '#A9A1C2', 'stroke-width': 1.6 });
    el(mG2, 'path', { d: `M${mb[0]} ${mb[1] - 4.6} v3.6 M${mb[0] - 3} ${mb[1] - 2.4} a4.2 4.2 0 1 0 6 0`, stroke: '#7E76A0', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' });
    const ml = P(o, x + 41, y + 11.6, 36.6);
    el(mG2, 'circle', { cx: ml[0], cy: ml[1], r: 3.2, fill: d.monLed === 'off' ? '#B8B2C8' : '#4CD69A', class: d.monLed === 'blink' ? 'blink' : null });
    el(mG2, 'circle', { cx: mb[0] + 4, cy: mb[1] + 1, r: 18, fill: 'transparent' });
    let rt = {};
    if (st.net) rt = drawRouter(svg, o, st);
    // 학생
    let others = null;
    if (!opt.bare) {
      const pp = opt.ox ? [[30, 56], [46, 62]] : [[-12, 24], [-6, 36]];
      person(svg, o, pp[0][0], pp[0][1], opt.shirt || '#BCD9F2', '#6B4E3D');
      const oG = st.net ? g(svg, { 'data-look': 'others', class: 'hot' }) : svg;
      person(oG, o, pp[1][0], pp[1][1], '#FF7A6B', '#4A4560');
      if (st.net) {
        others = P(o, pp[1][0], pp[1][1], 6);
        // 옆 사람이 든 태블릿
        el(oG, 'rect', { x: others[0] + 6, y: others[1] - 10, width: 14, height: 10, rx: 2, fill: '#5A5670' });
        el(oG, 'rect', { x: others[0] + 7.5, y: others[1] - 8.5, width: 11, height: 7, rx: 1, fill: othersOk(st) ? '#CDEBFF' : '#E3DFEE' });
        el(oG, 'circle', { cx: others[0], cy: others[1] - 8, r: 28, fill: 'transparent' });
      }
    }
    // 화면 속 연결 아이콘 자리 (화면 면 좌표 → 그림 좌표)
    const sf0 = P(o, x + 13.5, y + 11, 55.5), fu = 21.3, fv = 15.2;
    const netIcon = [sf0[0] + fu * C * o.k, sf0[1] + fu * S * o.k + fv * o.k];

    return {
      monPower: mb, monInput: ib, pcPower: pb, tap: sw,
      keyboard: P(o, x + 25, y + 24, 31.4), mouse: P(o, x + 41.7, y + 24.5, 31.6), screen: P(o, x + 27, y + 11, 47),
      router: rt.router, routerReset: rt.routerReset, others, net: st.net ? netIcon : null
    };
  }

  /* ---------------- 뒤에서 보기 ---------------- */
  // 뒤판 위 포트 자리 (u: 왼→오, v: 위→아래, 단위 = 아이소 칸)
  const PORT_UV = {
    'pc-power': [31, 7, 7, 4.6], 'mb-usb1': [6, 9, 4, 2], 'mb-usb2': [12, 9, 4, 2], 'mb-usb3': [6, 13, 4, 2], 'mb-usb4': [12, 13, 4, 2],
    'mb-lan': [6, 17, 5, 4.4], 'mb-hdmi': [6, 24, 6, 2.6], 'jack-green': [17.4, 21, 2.2, 2.2], 'jack-pink': [17.4, 25, 2.2, 2.2],
    'gpu-hdmi': [9, 49, 6, 2.6], 'gpu-dp': [19, 49, 6, 2.6]
  };
  const PORT_LABEL = { 'pc-power': '전원', 'mb-usb1': 'USB', 'mb-lan': '랜선', 'mb-hdmi': 'HDMI', 'gpu-hdmi': 'HDMI', 'gpu-dp': 'DP' };

  function drawBack(svg, st, d, mission) {
    const o = { ox: 820, oy: 616, k: 6.2 };
    const o2 = { ox: 440, oy: 600, k: 3.8 };
    const pos = {};
    // 바닥 그림자
    shadow(svg, o, 0, 0, 44, 20, 46, 0.12);
    shadow(svg, o2, 0, 0, 52, 12, 22, 0.1);
    // 모니터 뒷모습 (왼쪽 위)
    const om = { ox: 470, oy: 250, k: 4.2 };
    box(svg, om, 0, 0, 0, 14, 8, 1.4, '#D9D4E8');
    box(svg, om, 6, 3, 1.4, 2.4, 2.4, 9, '#CFC8E0');
    box(svg, om, -8, 2, 10, 30, 3, 19, '#E9E6F2', { left: '#F6F4FB', right: '#C6C0DA' });
    const mon = P(om, 7, 5, 16);
    el(svg, 'text', { x: mon[0] - 30, y: mon[1] - 80, 'font-size': 15, 'text-anchor': 'middle', 'font-family': 'Jua, sans-serif', fill: '#8B84A3' }, '모니터 뒤');
    // 책상 위 키보드·마우스 표시
    el(svg, 'text', { x: 720, y: 150, 'font-size': 15, 'text-anchor': 'middle', 'font-family': 'Jua, sans-serif', fill: '#8B84A3' }, '⌨️ 🖱️ 책상 위에서 내려옴');
    // 본체
    box(svg, o, 0, 0, 0, 44, 20, 74, '#E9E6F2', { left: '#F6F4FB', right: '#C6C0DA' });
    const F = faceY(svg, o, 0, 20, 74);
    // PSU 영역
    el(F, 'rect', { x: 26, y: 3, width: 15, height: 12, rx: 0.8, fill: '#DCD7EA' });
    el(F, 'circle', { cx: 30, cy: 9.5, r: 0, fill: 'none' });
    for (let i = 0; i < 4; i++) el(F, 'line', { x1: 27.5, y1: 4.6 + i * 0.9, x2: 30, y2: 4.6 + i * 0.9, stroke: '#C2BBD6', 'stroke-width': 0.3 });
    // 파워 스위치 (I = 켜짐, O = 꺼짐) — 눌린 쪽이 아래로 들어간다
    const psG = g(F, { 'data-hot': 'psu', 'data-look': 'psu', class: 'hot' });
    el(psG, 'rect', { x: 26.8, y: 8.6, width: 3.4, height: 5, rx: 0.5, fill: '#3D3A4F' });
    el(psG, 'rect', { x: 27.2, y: st.psu ? 8.9 : 11.2, width: 2.6, height: 2.2, rx: 0.3, fill: st.psu ? '#FF7A6B' : '#6E6A82' });
    el(psG, 'rect', { x: 27.2, y: st.psu ? 11.2 : 8.9, width: 2.6, height: 2.2, rx: 0.3, fill: '#4A4560' });
    el(psG, 'text', { x: 28.5, y: 10.5, 'font-size': 1.4, 'text-anchor': 'middle', fill: '#fff', 'font-weight': 700 }, 'I');
    el(psG, 'text', { x: 28.5, y: 12.8, 'font-size': 1.3, 'text-anchor': 'middle', fill: '#C9C3D9' }, 'O');
    el(psG, 'rect', { x: 25.6, y: 7.6, width: 5.8, height: 7, fill: 'transparent' });
    el(F, 'text', { x: 28.5, y: 16.6, 'font-size': 1.1, 'text-anchor': 'middle', fill: '#6E6A82', 'font-family': 'Jua, sans-serif' }, '스위치');
    // 메인보드 I/O
    el(g(F, { 'data-look': 'board' }), 'rect', { x: 4, y: 6, width: 18, height: 26, rx: 0.8, fill: '#DCD7EA' });
    el(F, 'text', { x: 13, y: 5.2, 'font-size': 1.4, 'text-anchor': 'middle', fill: '#8B84A3', 'font-family': 'Jua, sans-serif' }, '메인보드');
    // 확장 슬롯 / 그래픽카드
    for (let i = 0; i < 4; i++) el(F, 'rect', { x: 4, y: 40 + i * 4, width: 36, height: 3, rx: 0.3, fill: '#E3DFEE', stroke: '#CFC8E0', 'stroke-width': 0.2 });
    if (st.gpu) {
      el(g(F, { 'data-look': 'gpu' }), 'rect', { x: 4, y: 46, width: 36, height: 8, rx: 0.6, fill: '#C9C2DD', stroke: '#B1A9C9', 'stroke-width': 0.3 });
      el(F, 'text', { x: 30, y: 51.2, 'font-size': 1.4, 'text-anchor': 'start', fill: '#6E6A82', 'font-family': 'Jua, sans-serif' }, '그래픽카드');
    } else {
      el(g(F, { 'data-look': 'gpu' }), 'rect', { x: 4, y: 40, width: 36, height: 15, fill: 'transparent' });
      el(F, 'text', { x: 22, y: 51.5, 'font-size': 1.3, 'text-anchor': 'middle', fill: '#A9A1C2', 'font-family': 'Jua, sans-serif' }, '(그래픽카드 없음 — 빈 칸 덮개)');
    }
    // 발
    el(F, 'rect', { x: 3, y: 72, width: 6, height: 2, fill: '#B9B2CC' }); el(F, 'rect', { x: 35, y: 72, width: 6, height: 2, fill: '#B9B2CC' });
    // 포트들
    const ports = window.SIM.portsFor(st);
    ports.forEach(p => {
      if (p.area === 'tap') return;
      const uv = PORT_UV[p.id]; if (!uv) return;
      const [u, v, w, h] = uv;
      const pg = g(F, { 'data-port': p.id });
      if (p.kind === 'jack') {
        el(pg, 'circle', { cx: u + w / 2, cy: v + h / 2, r: w / 2 + 0.25, fill: p.color === 'green' ? '#7FC8A9' : '#FF9FB4' });
        el(pg, 'circle', { cx: u + w / 2, cy: v + h / 2, r: w / 4, fill: '#3D3A4F' });
      } else if (p.kind === 'pc-power') {
        el(pg, 'rect', { x: u, y: v, width: w, height: h, rx: 0.6, fill: '#4A4560' });
        for (let i = 0; i < 3; i++) el(pg, 'rect', { x: u + 1.3 + i * 1.8, y: v + 1.6, width: 0.7, height: 1.4, fill: '#B9B2CC' });
      } else {
        const fill = { usb: '#9C92B5', lan: '#F8E3A3', hdmi: '#5B9BD5', dp: '#7AA8D8' }[p.kind];
        const shape = p.kind === 'hdmi' ? `M${u} ${v} h${w} v${h * 0.6} l${-0.7} ${h * 0.4} h${-(w - 1.4)} l${-0.7} ${-h * 0.4} z`
          : p.kind === 'dp' ? `M${u} ${v} h${w} v${h} h${-(w - 0.9)} l${-0.9} ${-0.9} z`
          : `M${u} ${v} h${w} v${h} h${-w} z`;
        el(pg, 'path', { d: shape, fill: fill, stroke: '#7E76A0', 'stroke-width': 0.15 });
        if (p.kind === 'lan') el(pg, 'rect', { x: u + w / 2 - 0.9, y: v + h - 1, width: 1.8, height: 1, fill: '#C9B26A' });
      }
      if (PORT_LABEL[p.id]) el(F, 'text', { x: u + w / 2, y: v - 0.5, 'font-size': 1.1, 'text-anchor': 'middle', fill: '#6E6A82', 'font-family': 'Jua, sans-serif' }, PORT_LABEL[p.id]);
      pos[p.id] = P(o, u + w / 2, 20, 74 - (v + h / 2));
    });
    // 이어폰 단자 설명
    el(F, 'text', { x: 20.5, y: 23.6, 'font-size': 0.9, fill: '#3E9C76', 'font-family': 'Jua, sans-serif' }, '이어폰');
    el(F, 'text', { x: 20.5, y: 27.6, 'font-size': 0.9, fill: '#D9607C', 'font-family': 'Jua, sans-serif' }, '마이크');

    // 멀티탭
    const tapG = g(svg, {});
    box(tapG, o2, 0, 0, 0, 52, 12, 6, '#FFFFFF', { left: '#ECE8F2', right: '#D8D2E3' });
    ['tap1', 'tap2', 'tap3', 'tap4'].forEach((id, i) => {
      const p = P(o2, 7 + i * 11, 6, 6);
      el(tapG, 'ellipse', { cx: p[0], cy: p[1], rx: 11, ry: 6.4, fill: '#E2DCEB', 'data-port': id });
      el(tapG, 'circle', { cx: p[0] - 3.5, cy: p[1], r: 1.4, fill: '#9C92B5' }); el(tapG, 'circle', { cx: p[0] + 3.5, cy: p[1], r: 1.4, fill: '#9C92B5' });
      pos[id] = p;
    });
    const sw = P(o2, 49, 6, 6);
    const swG = g(svg, { 'data-hot': 'tap', 'data-look': 'tap', class: 'hot' });
    el(swG, 'rect', { x: sw[0] - 9, y: sw[1] - 7, width: 18, height: 12, rx: 3, fill: st.tap ? '#FF7A6B' : '#B9B2C8' });
    el(swG, 'circle', { cx: sw[0], cy: sw[1], r: 22, fill: 'transparent' });
    el(svg, 'text', { x: P(o2, 26, 12, 0)[0] - 20, y: P(o2, 26, 12, 0)[1] + 34, 'font-size': 15, 'text-anchor': 'middle', 'font-family': 'Jua, sans-serif', fill: '#8B84A3' }, '멀티탭');
    // 본체 전원선의 멀티탭 쪽 플러그 (늘 꽂혀 있음)
    plugShape(svg, pos.tap1, 'plug', '#4A4560');

    // 선의 출발점
    const anchors = {
      hdmi: P(om, 8, 2, 14), dp: P(om, 10, 2, 14), monpower: P(om, 4, 2, 14),
      mouse: [700, 160], keyboard: [740, 160], headset: [1190, 150], pcpower: pos.tap1, lan: [1250, 360]
    };
    if (st.cables.lan !== undefined) el(svg, 'text', { x: 1190, y: 336, 'font-size': 15, 'text-anchor': 'middle', 'font-family': 'Jua, sans-serif', fill: '#8B84A3' }, '📡 공유기에서 옴');
    return { o, pos, anchors, sw };
  }

  // 플러그 모양 (끝부분)
  function plugShape(parent, p, kind, color, extra) {
    const gr = g(parent, extra || {});
    const [x, y] = p;
    if (kind === 'plug') { el(gr, 'rect', { x: x - 9, y: y - 8, width: 18, height: 16, rx: 5, fill: color }); }
    else if (kind === 'jack') { el(gr, 'rect', { x: x - 4, y: y - 3, width: 8, height: 18, rx: 3, fill: color }); el(gr, 'rect', { x: x - 1.5, y: y - 9, width: 3, height: 7, rx: 1.2, fill: '#C9C3D9' }); }
    else if (kind === 'pc-power') { el(gr, 'rect', { x: x - 13, y: y - 9, width: 26, height: 22, rx: 5, fill: color }); }
    else { // hdmi, dp, usb, lan
      const w = kind === 'usb' ? 16 : 24;
      el(gr, 'rect', { x: x - w / 2, y: y - 4, width: w, height: 26, rx: 5, fill: color });
      el(gr, 'rect', { x: x - w / 2 + 3, y: y - 10, width: w - 6, height: 8, rx: 2, fill: '#C9C3D9' });
    }
    return gr;
  }

  window.ART = { drawFront, drawBack, plugShape, LOOK, LOOK_NAME, NET_ICON };
})();
