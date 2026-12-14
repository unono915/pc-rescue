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

  // 지도: zones 위치
  // 길 순서: 훈련소 → 전원실 → 연결실 → 창·파일실 → 단축키 도장 → 인터넷 상황실 → 종합 출동
  const ZPOS = { train: [30, 40], power: [100, 40], connect: [170, 40], window: [170, 110], keys: [100, 110], net: [30, 110], clip: [30, 165], rush: [100, 165] };
  const MAP_O = { ox: 660, oy: 180, k: 3.1 };
  function drawMap(svg, zones, progress, selected, onPick) {
    clear(svg);
    const o = MAP_O;
    island(svg, o, -10, -10, 220, 200, '#F4EEE6');
    const path = [[30, 40], [100, 40], [170, 40], [170, 110], [100, 110], [30, 110], [30, 165], [100, 165]];
    for (let i = 0; i < path.length - 1; i++) {
      const [a, b] = path[i], [c, d] = path[i + 1];
      const x = Math.min(a, c) - 5, y = Math.min(b, d) - 5, X = Math.max(a, c) + 5, Y = Math.max(b, d) + 5;
      poly(svg, [P(o, x, y, 0), P(o, X, y, 0), P(o, X, Y, 0), P(o, x, Y, 0)], '#E9DFD2');
    }
    // 장식은 구역 가운데(x, y)를 기준으로 그린다
    const draws = {
      train: (gr) => { box(gr, o, 20, 32, 4, 14, 18, 6, '#FFFFFF'); box(gr, o, 20, 32, 10, 14, 9, 2, '#BCD9F2'); },
      power: (gr) => { box(gr, o, 92, 34, 4, 16, 12, 8, '#FFFFFF'); const [a, b] = P(o, 100, 40, 12); el(gr, 'circle', { cx: a, cy: b, r: o.k * 3.2, fill: '#FF7A6B' }); },
      connect: (gr) => { box(gr, o, 162, 30, 4, 12, 20, 18, '#E9E6F2'); box(gr, o, 174, 36, 4, 6, 3, 2, '#5B9BD5'); },
      net: (gr, x, y) => { box(gr, o, x - 8, y - 6, 4, 16, 10, 5, '#FFFFFF'); box(gr, o, x - 6, y - 4, 9, 2, 2, 12, '#9C92B5'); box(gr, o, x + 4, y - 4, 9, 2, 2, 12, '#9C92B5'); },
      window: (gr, x, y) => { box(gr, o, x - 8, y - 8, 4, 14, 2, 12, '#FFFFFF'); box(gr, o, x - 4, y - 4, 4, 14, 2, 12, '#BCD9F2'); },
      keys: (gr, x, y) => { for (let i = 0; i < 3; i++) box(gr, o, x - 10 + i * 7, y - 4, 4, 6, 6, 4, '#FFFFFF'); },
      clip: (gr, x, y) => { box(gr, o, x - 9, y - 7, 4, 10, 13, 2, '#FFFFFF'); box(gr, o, x + 1, y - 3, 6, 10, 13, 2, '#BCD9F2'); box(gr, o, x - 6, y - 11, 6, 6, 3, 2, '#C9A27A'); },
      rush: (gr) => { box(gr, o, 92, 158, 4, 16, 14, 10, '#FF7A6B'); box(gr, o, 96, 161, 14, 8, 8, 6, '#FFFFFF'); }
    };
    const labels = [];
    zones.forEach((z) => {
      const [x, y] = ZPOS[z.id];
      const gr = g(svg, { class: 'zone-hot', 'data-zone': z.id });
      shadow(gr, o, x - 16, y - 14, 32, 28, 22, 0.08);
      box(gr, o, x - 16, y - 14, 0, 32, 28, 4, z.color);
      draws[z.id](gr, x, y);
      if (!z.ready) gr.setAttribute('opacity', '.6');
      gr.addEventListener('click', () => onPick(z.id));
      labels.push({ z, pos: P(o, x, y, 34) });
    });
    plant(svg, o, 200, 170); plant(svg, o, -2, 180);
    // 대원
    const cur = ZPOS[selected] || ZPOS.power;
    const pg = g(svg, { class: 'float' });
    person(pg, o, cur[0] + 16, cur[1] + 18, '#FF7A6B');
    return labels;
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
