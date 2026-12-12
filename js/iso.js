/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) */
/* 아이소메트릭(30°) 그리기 도우미 — 모든 그림은 코드로 그린다. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const C = Math.cos(Math.PI / 6), S = 0.5;

  function P(o, x, y, z) { return [o.ox + (x - y) * C * o.k, o.oy + (x + y) * S * o.k - z * o.k]; }

  function el(parent, tag, attrs, txt) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (txt !== undefined) e.textContent = txt;
    parent.appendChild(e);
    return e;
  }
  function poly(parent, pts, fill, extra) {
    return el(parent, 'polygon', Object.assign({ points: pts.map(a => a[0].toFixed(1) + ',' + a[1].toFixed(1)).join(' '), fill: fill }, extra || {}));
  }
  function g(parent, attrs) { return el(parent, 'g', attrs || {}); }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.round((n >> 16) * f)), gg = Math.min(255, Math.round((n >> 8 & 255) * f)), b = Math.min(255, Math.round((n & 255) * f));
    return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1);
  }

  // 3톤 면 음영 상자: top(밝음) / left(중간, y+d 면) / right(어두움, x+w 면)
  function box(parent, o, x, y, z, w, d, h, col, opt) {
    opt = opt || {};
    const top = col, left = opt.left || shade(col, 0.9), right = opt.right || shade(col, 0.78);
    const gr = g(parent, opt.attrs);
    poly(gr, [P(o, x, y + d, z), P(o, x + w, y + d, z), P(o, x + w, y + d, z + h), P(o, x, y + d, z + h)], left);
    poly(gr, [P(o, x + w, y, z), P(o, x + w, y + d, z), P(o, x + w, y + d, z + h), P(o, x + w, y, z + h)], right);
    poly(gr, [P(o, x, y, z + h), P(o, x + w, y, z + h), P(o, x + w, y + d, z + h), P(o, x, y + d, z + h)], top);
    return gr;
  }

  // 화면 하나에 쓰는 필터·그라디언트 (svg마다 고유 id)
  function defs(svg) {
    const i = svg.id;
    svg.insertAdjacentHTML('afterbegin', `<defs>
      <filter id="blur-${i}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="glow-${i}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
      <linearGradient id="scr-${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CDEBFF"/><stop offset="1" stop-color="#E9E0FF"/></linearGradient>
    </defs>`);
  }
  function U(node, n) { const r = node.ownerSVGElement || node; return `url(#${n}-${r.id})`; }

  // 길고 부드러운 그림자 (왼쪽 아래로 늘어남)
  function shadow(parent, o, x, y, w, d, len, op) {
    op = op === undefined ? 0.09 : op;
    poly(parent, [P(o, x, y + d, 0), P(o, x + w, y + d, 0), P(o, x + w + len * 0.2, y + d + len, 0), P(o, x - len * 0.15, y + d + len, 0)], '#5A4E7A', { opacity: op, filter: U(parent, 'blur') });
  }

  // 떠 있는 타일
  function island(parent, o, x, y, w, d, top) {
    const c = P(o, x + w / 2, y + d / 2, 0);
    el(parent, 'ellipse', { cx: c[0], cy: c[1] + o.k * 70, rx: (w + d) * C * o.k * 0.5, ry: (w + d) * S * o.k * 0.22, fill: '#7B6FA0', opacity: 0.12, filter: U(parent, 'blur') });
    box(parent, o, x, y, -26, w, d, 26, top || '#F4EEE6', { left: '#E6DCCF', right: '#D3C6B6' });
  }

  // 작은 사람
  function person(parent, o, x, y, shirt, hair) {
    const p = P(o, x, y, 0), k = o.k / 3.2, px = p[0], py = p[1];
    el(parent, 'ellipse', { cx: px - 4 * k, cy: py + 2 * k, rx: 9 * k, ry: 3.5 * k, fill: '#5A4E7A', opacity: 0.18 });
    el(parent, 'rect', { x: px - 3.6 * k, y: py - 11 * k, width: 3 * k, height: 11 * k, rx: 1.4 * k, fill: '#5D5878' });
    el(parent, 'rect', { x: px + 0.6 * k, y: py - 11 * k, width: 3 * k, height: 11 * k, rx: 1.4 * k, fill: '#4D4868' });
    el(parent, 'rect', { x: px - 5 * k, y: py - 24 * k, width: 10 * k, height: 14 * k, rx: 4 * k, fill: shirt || '#FF7A6B' });
    el(parent, 'circle', { cx: px, cy: py - 29 * k, r: 5 * k, fill: '#F6D2B8' });
    el(parent, 'path', { d: `M${px - 5.2 * k} ${py - 29 * k} a${5.2 * k} ${5.2 * k} 0 0 1 ${10.4 * k} 0 q${-5 * k} ${-2 * k} ${-10.4 * k} 0z`, fill: hair || '#4A4560' });
  }

  function plant(parent, o, x, y) {
    box(parent, o, x, y, 0, 8, 8, 9, '#FFB8A8');
    const a = P(o, x + 4, y + 4, 9);
    el(parent, 'circle', { cx: a[0], cy: a[1] - o.k * 6, r: o.k * 6, fill: '#9FD8BE' });
    el(parent, 'circle', { cx: a[0] + o.k * 4, cy: a[1] - o.k * 10, r: o.k * 4.5, fill: '#B9E6D1' });
  }

  window.ISO = { NS, C, S, P, el, poly, g, box, shade, defs, U, shadow, island, person, plant };
})();
