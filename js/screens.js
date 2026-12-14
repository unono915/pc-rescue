/* © 2026 yoonhojiji · 그림(무엇을 어떻게 그리는지)과 화면 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) · 그림 도우미 iso.js 는 MIT */
/* 타이틀·지도·구역·결과 화면 그림 */
(function () {
  'use strict';
  const { P, el, poly, g, box, defs, island, person, plant, shadow } = window.ISO;

  function clear(svg) { while (svg.firstChild) svg.removeChild(svg.firstChild); defs(svg); }

  function drawTitle(svg) {
    clear(svg);
    const o = { ox: 900, oy: 330, k: 5.2 };
    island(svg, o, -30, -20, 110, 90);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0)
      poly(svg, [P(o, -30 + i * 22, -20 + j * 22.5, 0), P(o, -8 + i * 22, -20 + j * 22.5, 0), P(o, -8 + i * 22, 2.5 + j * 22.5, 0), P(o, -30 + i * 22, 2.5 + j * 22.5, 0)], '#EFE7DC');
    const st = window.SIM.create({});
    // 책상 장면은 출동 화면 그림을 그대로 쓰되 위치만 옮긴다
    window.ART.drawFront(svg, st, window.SIM.derive(st), { bare: true, o: { ox: o.ox - 6 * window.ISO.C * o.k, oy: o.oy - 6 * window.ISO.S * o.k, k: o.k } });
    svg.querySelectorAll('.hot').forEach(n => n.classList.remove('hot'));
    plant(svg, o, -24, 46);
    box(svg, o, 64, -6, 0, 12, 30, 22, '#D8CEF2');
    for (let i = 0; i < 3; i++) box(svg, o, 65, -2 + i * 9, 22, 4, 4 + i, 3 + i * 2, ['#FFB8A8', '#BCD9F2', '#F8E3A3'][i]);
    person(svg, o, 40, 52, '#FF7A6B', '#4A4560');
    person(svg, o, 55, 60, '#BCD9F2', '#6B4E3D');
    person(svg, o, 10, 62, '#BFE6D6', '#2F2C3E');
    const fl = [[1120, 140, '#FFC4BC', '🖱️'], [1150, 600, '#BCD9F2', '⌨️'], [700, 640, '#F8E3A3', '🔌'], [700, 110, '#BFE6D6', '📶']];
    fl.forEach(([x, y, c, t], i) => {
      const gg = g(svg, { class: 'float', style: `animation-delay:${i * 0.7}s` });
      box(gg, { ox: x, oy: y, k: 3 }, -8, -8, 0, 16, 16, 6, c);
      el(gg, 'text', { x: x, y: y - 14, 'font-size': 26, 'text-anchor': 'middle' }, t);
    });
  }

  // 지도: 아래 꼭짓점 훈련소에서 출발해 위로 올라간다. 오른쪽으로 오르면 하드웨어 길, 왼쪽으로 오르면 PC 다루기 길, 두 길은 위 꼭짓점 종합 출동에서 만난다
  const ZPOS = { train: [186, 186], power: [186, 124], connect: [186, 62], net: [186, 0], window: [124, 186], keys: [62, 186], clip: [0, 186], rush: [0, 0] };
  const MAP_O = { ox: 640, oy: 168, k: 2.6 };
  const ROUTE = { hw: ['train', 'power', 'connect', 'net', 'rush'], pc: ['train', 'window', 'keys', 'clip', 'rush'] };
  // 길 표지판(지도 안쪽, 길 이름)이 놓일 땅 위치
  const SIGNS = { hw: [90, 15], pc: [15, 90] };
  function road(svg, o, A, B, col, w) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w, ny = dx / L * w, ex = dx / L * w, ey = dy / L * w;
    poly(svg, [P(o, A[0] + nx - ex, A[1] + ny - ey, 0), P(o, B[0] + nx + ex, B[1] + ny + ey, 0), P(o, B[0] - nx + ex, B[1] - ny + ey, 0), P(o, A[0] - nx - ex, A[1] - ny - ey, 0)], col);
  }
  // 길 위에 가는 쪽을 가리키는 화살표(땅에 그린 꺾쇠). 긴 길일수록 여러 개
  function arrows(svg, o, A, B, col) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, vx = -uy, vy = ux;
    const n = Math.max(1, Math.round((L - 40) / 34));
    for (let i = 1; i <= n; i++) {
      const t = 20 + (L - 40) * i / (n + 1), cx = A[0] + ux * t, cy = A[1] + uy * t;
      const pt = (f, s) => P(o, cx + ux * f + vx * s, cy + uy * f + vy * s, 0.2);
      poly(svg, [pt(7, 0), pt(-1, 7), pt(-5.5, 7), pt(2.5, 0), pt(-5.5, -7), pt(-1, -7)], col);
    }
  }
  function drawMap(svg, zones, progress, selected, onPick) {
    clear(svg);
    const o = MAP_O, R = window.DATA.ROADS;
    island(svg, o, -24, -24, 234, 234, '#F4EEE6');
    // 길: 갈래마다 색이 다르다
    Object.keys(ROUTE).forEach(k => {
      const ids = ROUTE[k];
      for (let i = 0; i < ids.length - 1; i++) road(svg, o, ZPOS[ids[i]], ZPOS[ids[i + 1]], R[k].color, 7);
      for (let i = 0; i < ids.length - 1; i++) arrows(svg, o, ZPOS[ids[i]], ZPOS[ids[i + 1]], R[k].arrow);
    });
    // 섬 가운데 장식
    plant(svg, o, 93, 93); plant(svg, o, 80, 108); plant(svg, o, 108, 80);
    // 장식은 구역 가운데(x, y)를 기준으로 그린다
    const draws = {
      train: (gr, x, y) => { box(gr, o, x - 10, y - 8, 4, 14, 18, 6, '#FFFFFF'); box(gr, o, x - 10, y - 8, 10, 14, 9, 2, '#BCD9F2'); },
      power: (gr, x, y) => { box(gr, o, x - 8, y - 6, 4, 16, 12, 8, '#FFFFFF'); const [a, b] = P(o, x, y, 12); el(gr, 'circle', { cx: a, cy: b, r: o.k * 3.2, fill: '#FF7A6B' }); },
      connect: (gr, x, y) => { box(gr, o, x - 8, y - 10, 4, 12, 20, 18, '#E9E6F2'); box(gr, o, x + 4, y - 4, 4, 6, 3, 2, '#5B9BD5'); },
      net: (gr, x, y) => { box(gr, o, x - 8, y - 6, 4, 16, 10, 5, '#FFFFFF'); box(gr, o, x - 6, y - 4, 9, 2, 2, 12, '#9C92B5'); box(gr, o, x + 4, y - 4, 9, 2, 2, 12, '#9C92B5'); },
      window: (gr, x, y) => { box(gr, o, x - 8, y - 8, 4, 14, 2, 12, '#FFFFFF'); box(gr, o, x - 4, y - 4, 4, 14, 2, 12, '#BCD9F2'); },
      keys: (gr, x, y) => { for (let i = 0; i < 3; i++) box(gr, o, x - 10 + i * 7, y - 4, 4, 6, 6, 4, '#FFFFFF'); },
      clip: (gr, x, y) => { box(gr, o, x - 9, y - 7, 4, 10, 13, 2, '#FFFFFF'); box(gr, o, x + 1, y - 3, 6, 10, 13, 2, '#BCD9F2'); box(gr, o, x - 6, y - 11, 6, 6, 3, 2, '#C9A27A'); },
      rush: (gr, x, y) => { box(gr, o, x - 8, y - 7, 4, 16, 14, 10, '#FF7A6B'); box(gr, o, x - 4, y - 4, 14, 8, 8, 6, '#FFFFFF'); }
    };
    const labels = [];
    // 뒤(위)에 있는 구역부터 그려야 겹칠 때 자연스럽다
    zones.slice().sort((p, q) => (ZPOS[p.id][0] + ZPOS[p.id][1]) - (ZPOS[q.id][0] + ZPOS[q.id][1])).forEach((z) => {
      const [x, y] = ZPOS[z.id];
      const gr = g(svg, { class: 'zone-hot', 'data-zone': z.id });
      shadow(gr, o, x - 16, y - 14, 32, 28, 22, 0.08);
      box(gr, o, x - 16, y - 14, 0, 32, 28, 4, z.color);
      draws[z.id](gr, x, y);
      if (!z.ready) gr.setAttribute('opacity', '.6');
      gr.addEventListener('click', () => onPick(z.id));
    });
    zones.forEach((z) => { const [x, y] = ZPOS[z.id]; labels.push({ z, pos: P(o, x, y, 34) }); });
    plant(svg, o, 214, 40); plant(svg, o, 40, 214); plant(svg, o, -18, 60);
    // 대원
    const cur = ZPOS[selected] || ZPOS.train;
    const pg = g(svg, { class: 'float' });
    person(pg, o, cur[0] + 16, cur[1] + 18, '#FF7A6B');
    const signs = Object.keys(SIGNS).map(k => ({ road: k, pos: P(o, SIGNS[k][0], SIGNS[k][1], 0) }));
    signs.push({ road: 'start', pos: P(o, ZPOS.train[0] + 30, ZPOS.train[1] + 30, 0) }); // 출발 표시: 훈련소 바로 아래
    return { labels, signs };
  }

  function drawZoneBg(svg) {
    clear(svg);
    const o = { ox: 640, oy: 250, k: 4 };
    island(svg, o, -40, -40, 180, 150, '#F4EEE6');
  }

  function drawResult(svg, st, d) {
    clear(svg);
    window.ART.drawFront(svg, st, d, { ox: 420 });
  }

  window.SCREENS = { drawTitle, drawMap, drawZoneBg, drawResult, clear };
})();
