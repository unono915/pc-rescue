/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) · 이 파일 속 화면에 나오는 학습 내용 글: CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) */
/* 창·파일실: 크게 본 화면 속 작은 운영체제 (마우스만 쓴다. 단축키는 단축키 도장에서)
   규칙 (design/rules.md 의 W1~W7)
   W1 최소화(—)는 창을 끄는 게 아니라 작업 표시줄로 내려 두는 것. 작업 표시줄 단추를 누르면 돌아온다. 끄는 것은 ✕.
   W2 창은 겹친다. 맨 앞 창만 다 보인다. 작업 표시줄 단추를 누르면 그 창이 맨 앞으로 온다.
   W3 최대화(▢)는 화면 가득, 다시 누르면(❐) 원래 크기. 제목 표시줄을 두 번 눌러도 같다.
   W4 창은 맨 위 제목 표시줄을 잡고 끌어 옮긴다.
   W5 인터넷에서 받은 파일은 보통 '다운로드' 폴더로 간다.
   W6 저장 창에서 저장 위치(폴더)와 파일 이름을 확인하고 저장한다. 처음 저장할 때는 '저장'도 저장 창을 연다.
   W7 지운 파일은 휴지통에 남는다. 복원하면 원래 자리로 간다. 휴지통을 비우면 되살릴 수 없다.
   W8 창 분할: 제목 표시줄을 잡고 화면 왼쪽·오른쪽 끝까지 끌면 화면 반쪽에 붙는다. 위쪽 끝은 최대화. 붙은 창을 끌어 내리면 원래 크기.
      단축키로는 Win+← / Win+→ (반쪽), Win+↑ (최대화), Win+↓ (원래 크기·내리기).
   단축키 도장 (K1~K7): 아래 화면 키보드의 Ctrl·Alt·Shift·Win 은 한 번 누르면 켜진 채로 있다가 다음 키와 함께 눌린다.
   진짜 키보드의 Ctrl 조합도 받는다. Alt+Tab·Win 조합은 보통 진짜 컴퓨터(운영체제)가 먼저 가져간다.
   그래서 화면 키보드로 연습하거나, 지원하는 브라우저(크롬·엣지 등)에서는 '전체 화면 + 키보드 잠금'으로 진짜 키를 게임이 받게 한다.
   시범(수리 맡기기)이 가짜 마우스 신호로도 움직일 수 있게, 모든 입력은 pointerdown·pointermove·pointerup·contextmenu 로만 받는다. */
(function () {
  'use strict';
  const T = window.TRAIN;
  const { div, DBL_MS, W, H, L } = T.h;
  const TB = 42, WH = H - TB;        // 작업 표시줄 높이, 창이 쓸 수 있는 높이
  const KBH = 152, KU = 34;          // 단축키 도장: 화면 키보드 칸 높이, 키 한 칸 크기
  const KROWS = [
    [['Tab', 'Tab', 1.5], ...'QWERTYUIOP'.split('').map(L), ['BracketLeft', '[', 1], ['BracketRight', ']', 1], ['Backslash', '\\', 1.5]],
    [['CapsLock', 'Caps Lock', 1.8], ...'ASDFGHJKL'.split('').map(L), ['Semicolon', ';', 1], ['Quote', "'", 1], ['Enter', 'Enter ↵', 2.2]],
    [['ShiftLeft', 'Shift', 1.9], ...'ZXCVBNM'.split('').map(L), ['Comma', ',', 1], ['Period', '.', 1], ['Slash', '/', 1], ['ShiftRight', 'Shift', 1.1], ['ArrowUp', '↑', 1], [null, '', 1]],
    [['ControlLeft', 'Ctrl', 1.5], ['MetaLeft', '⊞ Win', 1.3], ['AltLeft', 'Alt', 1.3], ['Lang2', '한자', 1.1], ['Space', 'Space', 4.5], ['Lang1', '한/영', 1.3], ['ControlRight', 'Ctrl', 1], ['ArrowLeft', '←', 1], ['ArrowDown', '↓', 1], ['ArrowRight', '→', 1]]
  ];
  const MOD = { ControlLeft: 'ctrl', ControlRight: 'ctrl', AltLeft: 'alt', AltRight: 'alt', ShiftLeft: 'shift', ShiftRight: 'shift', MetaLeft: 'win', MetaRight: 'win' };
  const MODKEY = { ctrl: 'ControlLeft', alt: 'AltLeft', shift: 'ShiftLeft', win: 'MetaLeft' };
  const keyName = (c) => c.startsWith('Key') ? c.slice(3) : ({ Escape: 'Esc', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' })[c] || c;
  // 글자 단위: 첫 글자(공백 아닌) 자리와, 마지막 글자 다음 자리
  const edges = (s) => { s = String(s || ''); const a = Math.max(0, s.search(/\S/)); let b = s.length; while (b > 0 && /\s/.test(s[b - 1])) b--; return [a, b]; };
  const range = (sel) => [Math.min(sel.a, sel.b), Math.max(sel.a, sel.b)];
  const FOLDER = { desktop: ['🖥️', '바탕화면'], docs: ['📄', '문서'], down: ['⬇️', '다운로드'], pics: ['🖼️', '사진'], usb: ['💾', 'USB (E:)'], trash: ['🗑️', '휴지통'] };
  const SIDE = ['desktop', 'docs', 'down', 'pics', 'usb'];
  const APP = { explorer: ['📁', '파일 탐색기'], browser: ['🧭', '브라우저'], note: ['📝', '메모장'], err: ['⚠️', '학습앱'] };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ficon = (n) => /\.hwp$/.test(n) ? '<i class="ic-file hwp">HWP</i>' : /\.png$/.test(n) ? '<i class="ic-file png">PNG</i>' : '<i class="ic-file">TXT</i>';

  /* 작은 운영체제 한 벌. spec.on(ev, arg, os) 로 출동이 일을 듣고, spec.done(os) 가 참이면 해결. */
  function makeOS(api, spec) {
    const fs = Object.assign({ desktop: [], docs: [], down: [], pics: [], usb: [], trash: [] }, JSON.parse(JSON.stringify(spec.files || {})));
    const wins = {}, closed = {};
    let order = [], menu = null, last = { key: null, t: 0 }, drag = null, sel = null, selDrag = null, fileDrag = null, boxDrag = null;
    const root = div('d-desk k-desk', null, api.screen);
    const wh = WH - (spec.kb ? KBH : 0), rootH = H - (spec.kb ? KBH : 0);
    if (spec.kb) root.style.bottom = KBH + 'px';
    const os = { fs, wins, api, root, dlg: null, flags: {}, mods: { ctrl: false, alt: false, shift: false, win: false }, fsel: new Set(), clip: null, switcher: null, snip: null, toastMsg: null };
    const on = (ev, arg) => { if (spec.on) spec.on(ev, arg, os); };

    const top = () => { for (let i = order.length - 1; i >= 0; i--) if (!wins[order[i]].min) return order[i]; return null; };
    os.top = top;
    const scale = () => api.screen.getBoundingClientRect().width / 868;
    function tapTwice(key, single, double) {
      const now = performance.now();
      if (last.key === key && now - last.t < DBL_MS) { last = { key: null, t: 0 }; double(); }
      else { last = { key, t: now }; if (single) single(); }
    }
    function after() { render(); api.touch(); if (spec.done && spec.done(os)) { api.goal(spec.goal(os)); api.ok(spec.okMsg || null, 'plug'); api.win(); return; } api.goal(spec.goal(os)); api.refreshHint(); }
    os.after = after;

    os.open = (id, o) => {
      const base = closed[id] || { id, x: 120, y: 40, w: 460, h: 300, text: '' };
      wins[id] = Object.assign({}, base, o || {}, { id, min: (o && o.min) || false, max: (o && o.max) || false });
      delete closed[id];
      order = order.filter(x => x !== id).concat(id);
    };
    const focus = (id) => { order = order.filter(x => x !== id).concat(id); };
    function winAct(id, a) {
      const w = wins[id]; if (!w) return;
      if (a === 'min') { w.min = true; on('min', id); }
      else if (a === 'max' && w.snap && !w.max) { w.snap = null; w.max = true; focus(id); on('max', id); }
      else if (a === 'max') { w.max = !w.max; focus(id); on(w.max ? 'max' : 'unmax', id); }
      else if (a === 'close') { closed[id] = w; delete wins[id]; order = order.filter(x => x !== id); on('close', id); }
      after();
    }
    function taskbar(id) {
      const w = wins[id];
      if (!w) { os.open(id, id === 'explorer' ? { folder: 'docs', x: 70, y: 30, w: 640, h: 380 } : {}); on('openApp', id); }
      else if (w.min) { w.min = false; focus(id); on('restore', id); }
      else if (top() === id) { w.min = true; on('min', id); }
      else { focus(id); on('front', id); }
      after();
    }
    function closeMenu() { if (menu) { menu.remove(); menu = null; } }
    function openMenu(x, y, items) {
      closeMenu();
      menu = div('d-menu k-menu', items.map(([k, t]) => k === '-' ? '<hr>' : `<div data-k="menu-${k}" data-m="${k}">${t}</div>`).join(''), root);
      menu.style.left = Math.min(x, W - 200) + 'px'; menu.style.top = Math.min(y, wh - items.length * 36) + 'px';
      return menu;
    }
    const localXY = (e) => { const r = api.screen.getBoundingClientRect(), sc = scale(); return [(e.clientX - r.left) / sc - 14, (e.clientY - r.top) / sc - 14]; };

    /* 끌기는 창(window) 전체에서 따라간다: 화면 키보드 위나 화면 밖으로 나가도 끊기지 않게 */
    let tracking = false;
    function trackDrag() {
      if (tracking) return; tracking = true;
      const mv = (e) => onMove(e);
      const up = (e) => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); tracking = false; endDrag(e); };
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    }
    function onMove(e) {
      if (!root.isConnected) return;
      if (fileDrag) { fileMove(e); return; }
      if (boxDrag) { boxMove(e); return; }
      if (selDrag) { selMove(e); return; }
      if (os.snip && os.snip.a) { snipMove(e); return; }
      if (!drag) return;
      // 제목 표시줄을 잡고 움직인다 (W4)
      const w = wins[drag.id]; if (!w) return;
      const sc = scale(), [lx, ly] = localXY(e);
      const el = root.querySelector(`[data-k="win-${drag.id}"]`); // 앞으로 가져오며 다시 그려졌을 수 있다
      // 반쪽에 붙은 창을 끌어 내면 원래 크기로 (잡은 자리는 손 밑에 그대로)
      if (drag.snap) {
        if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 8) return;
        const r = (lx - (drag.snap === 'L' ? 0 : W / 2)) / (W / 2);
        w.snap = null; drag.snap = null;
        drag.x = lx - r * w.w; drag.y = 0; drag.sx = e.clientX; drag.sy = e.clientY;
        if (el) { el.style.width = w.w + 'px'; el.style.height = w.h + 'px'; }
      }
      w.x = Math.max(-(w.w - 90), Math.min(W - 90, drag.x + (e.clientX - drag.sx) / sc));
      w.y = Math.max(0, Math.min(wh - 34, drag.y + (e.clientY - drag.sy) / sc));
      if (el) { el.style.left = w.x + 'px'; el.style.top = w.y + 'px'; }
      drag.moved = true;
      // 화면 끝에 닿으면 붙을 자리를 미리 보여 준다 (W8)
      const side = lx <= 8 ? 'L' : lx >= W - 8 ? 'R' : ly <= 3 ? 'T' : null;
      if (side !== drag.side) {
        drag.side = side;
        let pv = root.querySelector('.k-snapprev');
        if (!side) { if (pv) pv.remove(); }
        else {
          if (!pv) pv = div('k-snapprev', null, root);
          pv.style.left = (side === 'R' ? W / 2 : 0) + 'px'; pv.style.width = (side === 'T' ? W : W / 2) + 'px'; pv.style.height = wh + 'px';
        }
      }
    }
    function endDrag(e) {
      if (!root.isConnected) { selDrag = drag = fileDrag = boxDrag = null; return; }
      if (fileDrag) { fileEnd(); return; }
      if (boxDrag) { boxEnd(); return; }
      if (selDrag) { const d = selDrag; selDrag = null; on('select', d); after(); return; }
      if (os.snip && os.snip.a) { snipEnd(e); return; }
      if (!drag) return; const d = drag; drag = null;
      const pv = root.querySelector('.k-snapprev'); if (pv) pv.remove();
      const w = wins[d.id];
      if (d.side && w) {
        if (d.side === 'T') { w.max = true; on('max', d.id); }
        else { w.snap = d.side; on('snap', { id: d.id, side: d.side }); }
        after(); return;
      }
      if (d.moved) { on('move', d.id); after(); }
    }
    root.addEventListener('pointerdown', (e) => {
      if (menu && !e.target.closest('.k-menu')) closeMenu();
      if (e.button === 0 && e.target === root) { sel = null; root.querySelectorAll('.d-icon.sel').forEach(n => n.classList.remove('sel')); }
    });

    function render() {
      closeMenu();
      root.innerHTML = '';
      // 바탕화면 아이콘: 휴지통 + 바탕화면 파일
      const icons = [['trash', '휴지통']].concat(fs.desktop.map(n => ['f', n]));
      icons.forEach(([k, name], i) => {
        const art = k === 'trash' ? '<i class="ic-trash"></i>' : ficon(name);
        const n = div('d-icon' + (k === 'trash' && fs.trash.length ? ' full' : '') + (sel === 'icon-' + name ? ' sel' : ''), `${art}<span>${esc(name)}</span>`, root);
        n.dataset.k = 'icon-' + (k === 'trash' ? 'trash' : name);
        n.style.left = (16 + Math.floor(i / 4) * 104) + 'px'; n.style.top = (14 + (i % 4) * 104) + 'px';
        n.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          tapTwice('icon-' + name, () => { sel = 'icon-' + name; root.querySelectorAll('.d-icon.sel').forEach(x => x.classList.remove('sel')); n.classList.add('sel'); },
            () => { if (k === 'trash') { os.open('explorer', { folder: 'trash', x: 90, y: 30, w: 640, h: 380 }); on('folder', 'trash'); after(); } else { on('openFile', { name, folder: 'desktop' }); after(); } });
        });
      });
      // 창 (뒤 → 앞)
      order.forEach((id, zi) => {
        const w = wins[id];
        const el = div('d-win k-win' + (top() === id ? ' on' : '') + (w.max ? ' max' : ''), null, root);
        el.dataset.k = 'win-' + id;
        if (w.min) el.style.display = 'none';
        if (w.full) { el.classList.add('full'); el.style.left = '0px'; el.style.top = '0px'; el.style.width = W + 'px'; el.style.height = rootH + 'px'; }
        else if (w.max) { el.style.left = '0px'; el.style.top = '0px'; el.style.width = W + 'px'; el.style.height = wh + 'px'; }
        else if (w.snap) { el.style.left = (w.snap === 'L' ? 0 : W / 2) + 'px'; el.style.top = '0px'; el.style.width = (W / 2) + 'px'; el.style.height = wh + 'px'; }
        else { el.style.left = w.x + 'px'; el.style.top = w.y + 'px'; el.style.width = w.w + 'px'; el.style.height = w.h + 'px'; }
        el.style.zIndex = 10 + zi;
        const title = id === 'explorer' ? FOLDER[w.folder][1] : id === 'note' ? `${w.dirty ? '*' : ''}${w.file || '제목 없음'} - 메모장` : (w.title || '브라우저');
        el.innerHTML = `<div class="d-win-title" data-k="title-${id}"><span>${(id === 'explorer' ? FOLDER[w.folder][0] : APP[id][0])} ${esc(title)}</span>
          <span class="d-win-btns"><b data-w="min" data-k="btn-min-${id}" title="최소화">—</b><b data-w="max" data-k="btn-max-${id}" title="${w.max ? '이전 크기로' : '최대화'}">${w.max ? '❐' : '▢'}</b><b data-w="close" class="x" data-k="btn-close-${id}" title="닫기">✕</b></span></div>
          <div class="k-body">${body(w)}</div>`;
        el.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 || e.target.closest('[data-w]')) return;
          let ch = false;
          if (w.sel && !e.target.closest('.k-sel')) { w.sel = null; ch = true; }
          if (top() !== id) { focus(id); on('front', id); ch = true; }
          if (ch) after();
        });
        const tt = el.querySelector('.d-win-title');
        tt.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 || e.target.closest('[data-w]')) return;
          tapTwice('title-' + id, () => { if (!w.max && !w.full) { drag = { id, sx: e.clientX, sy: e.clientY, x: w.x, y: w.y, moved: false, snap: w.snap || null, side: null }; trackDrag(); } }, () => { drag = null; winAct(id, 'max'); });
        });
        el.querySelectorAll('[data-w]').forEach(b => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.button === 0) winAct(id, b.dataset.w); }));
        wire(el, w);
      });
      // 저장 창 (W6)
      if (os.dlg) drawDialog();
      if (os.switcher) drawSwitcher();
      if (os.snip) drawSnip();
      if (os.toastMsg) div('k-toast', os.toastMsg, root);
      // 작업 표시줄 (전체 화면 창이 맨 앞이면 숨는다)
      if (top() && wins[top()].full) return;
      const tb = div('d-taskbar k-taskbar', `<span class="d-start" data-k="start"><i></i>시작</span>
        <span class="k-apps">${(spec.pinned || ['explorer', 'browser', 'note']).map(id => `<b class="k-app${wins[id] ? ' run' : ''}${top() === id ? ' on' : ''}" data-k="tb-${id}" title="${APP[id][1]}">${APP[id][0]}<small>${APP[id][1]}</small></b>`).join('')}</span>
        <span class="d-clock">🔊 3:20</span>`, root);
      tb.querySelectorAll('.k-app').forEach(b => b.addEventListener('pointerdown', (e) => { if (e.button === 0) taskbar(b.dataset.k.slice(3)); }));
      tb.querySelector('.d-start').addEventListener('pointerdown', (e) => { if (e.button === 0) api.tip('이번 출동은 시작 단추 없이도 돼요. 화면 아래 작업 표시줄과 창을 살펴봐요.'); });
    }

    /* 파일 끌어 놓기: 왼쪽 폴더 목록·바탕화면·휴지통 위에 놓으면 옮긴다 (휴지통에서 꺼내면 복원) */
    function dropAt(e) {
      const t = document.elementFromPoint(e.clientX, e.clientY), d = fileDrag;
      if (!t || !root.contains(t)) return {};
      let to = null, el = null;
      const s = t.closest('.k-exp [data-f]');
      if (s) { to = s.dataset.f; el = s; }
      else if (t.closest('[data-k="icon-trash"]')) { to = 'trash'; el = t.closest('[data-k="icon-trash"]'); }
      else if (t === root || t.closest('.d-icon')) to = 'desktop';
      return to && to !== d.from ? { to, el } : {};
    }
    function fileMove(e) {
      const d = fileDrag;
      if (!d.moved) {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
        d.moved = true; closeMenu();
        d.ghost = div('k-ghost', `${ficon(d.names[0])}<span>${d.names.length > 1 ? `파일 ${d.names.length}개` : esc(d.names[0])}</span>`, root);
      }
      const [x, y] = localXY(e);
      d.ghost.style.left = (x + 10) + 'px'; d.ghost.style.top = (y + 10) + 'px';
      const t = dropAt(e);
      if (d.dropEl !== (t.el || null)) { if (d.dropEl) d.dropEl.classList.remove('k-drop'); d.dropEl = t.el || null; if (d.dropEl) d.dropEl.classList.add('k-drop'); }
      root.classList.toggle('k-drop-desk', t.to === 'desktop');
      d.drop = t.to || null;
    }
    function fileEnd() {
      const d = fileDrag; fileDrag = null;
      if (d.ghost) d.ghost.remove();
      if (d.dropEl) d.dropEl.classList.remove('k-drop');
      root.classList.remove('k-drop-desk');
      if (!d.moved) {
        // 끌지 않고 눌렀다 떼면 그 파일 하나만 고른다
        if (d.keep) { os.fsel = new Set([d.name]); root.querySelectorAll('.k-file.sel').forEach(x => { if (x.dataset.n !== d.name) x.classList.remove('sel'); }); }
        return;
      }
      if (!d.drop) { api.touch(); return; }
      const { names, from } = d, to = d.drop;
      if (from === 'trash') {
        names.forEach(n => { const i = fs.trash.findIndex(t => t.name === n); if (i < 0) return; const t = fs.trash.splice(i, 1)[0]; if (!fs[to].includes(n)) fs[to].push(n); on('restoreFile', Object.assign({}, t, { to, drag: true })); });
      } else if (to === 'trash') {
        names.forEach(n => { fs[from] = fs[from].filter(x => x !== n); fs.trash.push({ name: n, from }); on('deleteFile', n); });
      } else {
        names.forEach(n => { fs[from] = fs[from].filter(x => x !== n); if (!fs[to].includes(n)) fs[to].push(n); });
        on('dragFiles', { names, from, to });
      }
      if (os.stopped) return;
      os.fsel.clear();
      toast(`${from === 'trash' ? '♻️' : to === 'trash' ? '🗑️' : '📁'} ${names.length > 1 ? `파일 ${names.length}개를` : esc(names[0]) + '을(를)'} ${FOLDER[to][1]}(으)로 ${from === 'trash' ? '복원했어요' : '옮겼어요'}`);
      after();
    }

    // 빈 곳에서 끌어 네모 안에 든 파일을 고른다 (끌지 않고 누르면 고른 것을 푼다)
    function boxFiles() { return [...root.querySelectorAll('[data-k="win-explorer"] .k-file')]; }
    function boxMove(e) {
      const d = boxDrag;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
      d.moved = true;
      const [lx, ly] = localXY(e);
      let bx = root.querySelector('.k-box'); if (!bx) bx = div('k-box', null, root);
      bx.style.left = Math.min(d.lx, lx) + 'px'; bx.style.top = Math.min(d.ly, ly) + 'px';
      bx.style.width = Math.abs(lx - d.lx) + 'px'; bx.style.height = Math.abs(ly - d.ly) + 'px';
      const x1 = Math.min(d.sx, e.clientX), x2 = Math.max(d.sx, e.clientX), y1 = Math.min(d.sy, e.clientY), y2 = Math.max(d.sy, e.clientY);
      os.fsel = new Set();
      boxFiles().forEach(n => {
        const r = n.getBoundingClientRect(), hit = r.left < x2 && r.right > x1 && r.top < y2 && r.bottom > y1;
        n.classList.toggle('sel', hit); if (hit) os.fsel.add(n.dataset.n);
      });
    }
    function boxEnd() {
      const d = boxDrag; boxDrag = null;
      const bx = root.querySelector('.k-box'); if (bx) bx.remove();
      const w = wins.explorer; if (!w) return;
      if (!d.moved) { if (os.fsel.size) { os.fsel.clear(); after(); } return; }
      const names = fs[w.folder].filter(n => os.fsel.has(n));
      on('boxSelect', { names, folder: w.folder });
      if (names.length && names.length === fs[w.folder].length) on('selectAll', 'box');
      after();
    }

    function body(w) {
      if (w.id === 'note') {
        return `<div class="k-menubar"><span data-k="note-file" data-mb="file">파일</span><span data-mb="edit">편집</span><span data-mb="view">보기</span></div>${selBlock(w, 'note', w.text, 'k-text')}`;
      }
      if (w.id === 'browser') {
        if (w.video) return `<div class="k-video">${w.video}</div>`;
        const board = w.board ? `<div class="k-board"><div class="k-board-h">✏️ 질문 올리기 <small>— 선생님께</small></div>
          <div class="k-board-box${w.boardFocus ? ' on' : ''}" data-k="board-box">${w.boardImg ? `<span class="k-shot${w.boardImg.ok ? ' ok' : ''}">${w.boardImg.ok ? '⚠️ 오류 창 사진' : '🖼️ 다른 곳을 찍은 사진'}</span>` : (w.boardFocus ? '<i class="k-caret"></i>' : '여기를 누르고 붙여 넣어요')}</div>
          <b class="k-btn main" data-k="board-send">올리기</b></div>` : '';
        return `<div class="k-addr">🔒 ${esc(w.url || '')}</div><div class="k-page">${w.page || ''}${w.quote != null ? selBlock(w, 'quote', w.quote, 'k-quote') : ''}</div>${board}${w.dl ? `<div class="k-dlbar">⬇️ <b>${esc(w.dl)}</b> 다운로드 완료</div>` : ''}`;
      }
      if (w.id === 'err') return `<div class="k-err"><b>⚠️</b><div><b class="k-err-h">학습앱이 응답하지 않습니다</b><br>오류 코드: <code>LX-404</code><br><small>문제가 계속되면 선생님께 알려 주세요.</small></div></div>`;
      const f = w.folder, list = f === 'trash' ? fs.trash : fs[f].map(name => ({ name }));
      return `<div class="k-exp"><div class="k-side">${SIDE.map(s => `<div class="k-side-i${f === s ? ' on' : ''}" data-k="side-${s}" data-f="${s}">${FOLDER[s][0]} ${FOLDER[s][1]}</div>`).join('')}
          <div class="k-side-i${f === 'trash' ? ' on' : ''}" data-k="side-trash" data-f="trash">${FOLDER.trash[0]} ${FOLDER.trash[1]}</div></div>
        <div class="k-main"><div class="k-path">${FOLDER[f][0]} ${FOLDER[f][1]}${f === 'trash' && fs.trash.length ? '<b class="k-tbtn" data-k="trash-empty">휴지통 비우기</b>' : ''}</div>
          <div class="k-list">${list.length ? list.map(x => `<div class="k-file${os.fsel.has(x.name) ? ' sel' : ''}" data-k="file-${esc(x.name)}" data-n="${esc(x.name)}">${ficon(x.name)}<span>${esc(x.name)}</span>${x.from ? `<em>원래 위치: ${FOLDER[x.from][1]}</em>` : ''}</div>`).join('') : '<div class="k-empty">비어 있어요</div>'}</div></div></div>`;
    }

    function wire(el, w) {
      el.querySelectorAll('.k-sel').forEach(blk => blk.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const key = blk.dataset.sel, h = hit(blk, e);
        const at = h ? (h.after ? h.i + 1 : h.i) : String(textOf(w, key) || '').length;
        // 한 번 누르기는 커서만 옮긴다. 끌어야 고른다
        w.sel = null; w.caret = { key, i: at }; selDrag = { id: w.id, key, a: at };
        blk.querySelectorAll('.ch.on').forEach(x => x.classList.remove('on'));
        const c = blk.querySelector('.k-caret'); if (c) c.remove();
        if (key === 'note') { const n = blk.querySelector(`.ch[data-i="${at}"]`); const ci = document.createElement('i'); ci.className = 'k-caret'; if (n) blk.insertBefore(ci, n); else blk.appendChild(ci); }
        trackDrag();
      }));
      if (w.id === 'browser' && w.board) {
        el.querySelector('[data-k=board-box]').addEventListener('pointerdown', (e) => { if (e.button !== 0) return; w.boardFocus = true; focus('browser'); on('boardFocus'); after(); });
        el.querySelector('[data-k=board-send]').addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); on('send', w.boardImg); after(); });
      }
      if (w.id === 'note') {
        el.querySelectorAll('[data-mb]').forEach(m => m.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          if (spec.kb && m.dataset.mb === 'edit') { api.tip('이번엔 메뉴 대신 단축키로 해 봐요! 아래 화면 키보드를 써도 돼요.'); return; }
          if (m.dataset.mb !== 'file') { api.tip('저장은 ‘파일’ 메뉴에 있어요.'); return; }
          const r = m.getBoundingClientRect(), [x, y] = localXY({ clientX: r.left, clientY: r.bottom });
          const mm = openMenu(x, y, [['new', '새로 만들기'], ['openf', '열기…'], ['save', '저장'], ['saveas', '다른 이름으로 저장…'], ['-'], ['quit', '끝내기']]);
          mm.querySelectorAll('[data-m]').forEach(it => it.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation(); if (ev.button !== 0) return;
            const k = it.dataset.m; closeMenu();
            if (k === 'save' && w.file) { w.dirty = false; on('saved', { folder: w.saved, name: w.file }); after(); }
            else if (k === 'save' || k === 'saveas') { os.dlg = { folder: spec.saveDefault || 'docs', name: w.file || spec.saveName || '제목 없음.txt' }; on('dialog'); after(); }
            else api.tip('그 메뉴가 아니에요. ‘저장’이나 ‘다른 이름으로 저장’을 찾아봐요.');
          }));
        }));
        return;
      }
      if (w.id !== 'explorer') return;
      el.querySelectorAll('[data-f]').forEach(s => s.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); w.folder = s.dataset.f; os.fsel.clear(); focus('explorer'); on('folder', w.folder); after(); }));
      const empty = el.querySelector('[data-k=trash-empty]');
      if (empty) empty.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); on('emptyTrash'); if (!os.stopped) { fs.trash = []; after(); } });
      const lst = el.querySelector('.k-list');
      if (lst && w.folder !== 'trash') lst.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.target.closest('.k-file')) return;
        const [lx, ly] = localXY(e);
        boxDrag = { sx: e.clientX, sy: e.clientY, lx, ly, moved: false };
        trackDrag();
      });
      el.querySelectorAll('.k-file').forEach(n => {
        const name = n.dataset.n, inTrash = w.folder === 'trash';
        n.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          // 여러 개 고른 파일 중 하나를 잡으면, 고른 것 전부를 함께 끈다
          const keep = !inTrash && os.fsel.has(name) && os.fsel.size > 1;
          tapTwice('file-' + name, () => { if (keep) return; os.fsel = new Set([name]); el.querySelectorAll('.k-file.sel').forEach(x => x.classList.remove('sel')); n.classList.add('sel'); },
            () => { if (inTrash) api.tip('휴지통 안의 파일은 바로 열 수 없어요. 오른쪽 클릭하거나, 밖으로 끌어 놓아요.'); else { on('openFile', { name, folder: w.folder }); after(); } });
          const names = keep ? [...os.fsel].filter(x => fs[w.folder].includes(x)) : [name];
          fileDrag = { name, names, keep, from: w.folder, sx: e.clientX, sy: e.clientY, moved: false, ghost: null, drop: null, dropEl: null };
          trackDrag();
        });
        n.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          os.fsel = new Set([name]); el.querySelectorAll('.k-file.sel').forEach(x => x.classList.remove('sel')); n.classList.add('sel');
          const [x, y] = localXY(e);
          const mm = openMenu(x, y, inTrash ? [['restore', '복원'], ['-'], ['purge', '영구 삭제']] : [['openf', '열기'], ['-'], ['del', '삭제'], ['rename', '이름 바꾸기']]);
          mm.querySelectorAll('[data-m]').forEach(it => it.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation(); if (ev.button !== 0) return;
            const k = it.dataset.m; closeMenu();
            if (k === 'restore') { const i = fs.trash.findIndex(t => t.name === name); const t = fs.trash.splice(i, 1)[0]; fs[t.from].push(t.name); on('restoreFile', t); after(); }
            else if (k === 'purge') { on('purge', name); if (!os.stopped) { fs.trash = fs.trash.filter(t => t.name !== name); after(); } }
            else if (k === 'openf') { on('openFile', { name, folder: w.folder }); after(); }
            else if (k === 'del') { fs[w.folder] = fs[w.folder].filter(x => x !== name); fs.trash.push({ name, from: w.folder }); on('deleteFile', name); after(); }
            else api.tip('이번 출동에서는 그 메뉴가 필요 없어요.');
          }));
          api.touch();
        });
      });
    }

    function drawDialog() {
      const d = os.dlg, note = wins.note;
      const box = div('k-dlg', `<div class="d-win-title"><span>💾 다른 이름으로 저장</span></div>
        <div class="k-dlg-body"><div class="k-side">${SIDE.map(s => `<div class="k-side-i${d.folder === s ? ' on' : ''}" data-k="dlg-side-${s}" data-f="${s}">${FOLDER[s][0]} ${FOLDER[s][1]}</div>`).join('')}</div>
          <div class="k-main"><div class="k-where">저장 위치: <b>${FOLDER[d.folder][0]} ${FOLDER[d.folder][1]}</b></div>
            <div class="k-list small">${fs[d.folder].length ? fs[d.folder].map(n => `<div class="k-file dim">${ficon(n)}<span>${esc(n)}</span></div>`).join('') : '<div class="k-empty">비어 있어요</div>'}</div>
            <label class="k-name">파일 이름 <input data-k="dlg-name" value="${esc(d.name)}" spellcheck="false"></label>
            <div class="k-dlg-btns"><b data-k="dlg-save" class="k-btn main">저장</b><b data-k="dlg-cancel" class="k-btn">취소</b></div></div></div>`, root);
      box.querySelectorAll('[data-f]').forEach(s => s.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; d.name = box.querySelector('input').value; d.folder = s.dataset.f; on('dlgFolder', d.folder); after(); }));
      box.querySelector('[data-k=dlg-cancel]').addEventListener('pointerdown', (e) => { if (e.button !== 0) return; os.dlg = null; on('dlgCancel'); after(); });
      box.querySelector('[data-k=dlg-save]').addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        let name = box.querySelector('input').value.trim() || '제목 없음';
        if (!/\.[a-z]+$/i.test(name)) name += '.txt';
        if (!fs[d.folder].includes(name)) fs[d.folder].push(name);
        if (note) { note.file = name; note.saved = d.folder; }
        os.dlg = null;
        on('saved', { folder: d.folder, name });
        after();
      });
    }

    /* ---------- 글자 고르기 (끌어서 파랗게) ---------- */
    function selBlock(w, key, text, cls) {
      const s = String(text || ''), sel = w.sel && w.sel.key === key ? range(w.sel) : null, [fa, fb] = edges(s);
      // 메모장이 맨 앞이고 고른 글자가 없으면 깜빡이는 커서(글자가 들어갈 자리)를 보여 준다
      const ci = key === 'note' && !sel && top() === w.id ? Math.min(s.length, w.caret && w.caret.key === key ? w.caret.i : s.length) : -1;
      let h = '';
      for (let i = 0; i < s.length; i++) {
        if (i === ci) h += '<i class="k-caret"></i>';
        const mark = i === fa ? ` data-k="${key}-first"` : i === fb - 1 ? ` data-k="${key}-last"` : '';
        h += `<span class="ch${sel && i >= sel[0] && i < sel[1] ? ' on' : ''}" data-i="${i}"${mark}>${esc(s[i])}</span>`;
      }
      if (ci === s.length) h += '<i class="k-caret"></i>';
      return `<div class="${cls} k-sel" data-sel="${key}">${h}</div>`;
    }
    // 마우스에서 가장 가까운 글자와, 그 글자의 오른쪽 절반인지
    function hit(blk, e) {
      let best = null, bd = 1e12;
      blk.querySelectorAll('.ch').forEach(sp => {
        const r = sp.getBoundingClientRect(); if (!r.width && !r.height) return;
        const dx = e.clientX < r.left ? r.left - e.clientX : e.clientX > r.right ? e.clientX - r.right : 0;
        const dy = e.clientY < r.top ? r.top - e.clientY : e.clientY > r.bottom ? e.clientY - r.bottom : 0;
        const d = dy * 100000 + dx; if (d < bd) { bd = d; best = { i: +sp.dataset.i, after: e.clientX > r.left + r.width / 2 }; }
      });
      return best;
    }
    function selMove(e) {
      const w = wins[selDrag.id]; if (!w) return;
      const blk = root.querySelector(`[data-k="win-${selDrag.id}"] [data-sel="${selDrag.key}"]`); if (!blk) return;
      const h = hit(blk, e); if (!h) return;
      // 앞으로 끌면 손 밑 글자까지, 뒤로 끌면 손 밑 글자부터 고른다
      const b = h.i >= selDrag.a ? h.i + 1 : h.i;
      w.sel = b === selDrag.a ? null : { key: selDrag.key, a: selDrag.a, b };
      const [lo, hi] = w.sel ? range(w.sel) : [-1, -1];
      blk.querySelectorAll('.ch').forEach(sp => sp.classList.toggle('on', +sp.dataset.i >= lo && +sp.dataset.i < hi));
      const c = blk.querySelector('.k-caret'); if (c) c.style.display = w.sel ? 'none' : '';
    }
    const textOf = (w, key) => key === 'note' ? w.text : w.quote;
    const selText = (w) => { if (!w.sel) return ''; const [lo, hi] = range(w.sel); return String(textOf(w, w.sel.key) || '').slice(lo, hi); };
    os.selText = selText;
    os.fullSel = (w, key) => { if (!w || !w.sel || w.sel.key !== key) return false; const [fa, fb] = edges(textOf(w, key)); const [lo, hi] = range(w.sel); return lo <= fa && hi >= fb; };
    // 메모장 글 바꾸기: 고른 글자(없으면 커서 자리)를 ins 로 바꾼다
    function noteReplace(w, ins) {
      const s = w.text || '', [lo, hi] = w.sel && w.sel.key === 'note' ? range(w.sel) : (() => { const c = Math.min(s.length, w.caret && w.caret.key === 'note' ? w.caret.i : s.length); return [c, c]; })();
      (w.undo = w.undo || []).push(s);
      w.text = s.slice(0, lo) + ins + s.slice(hi); w.sel = null; w.caret = { key: 'note', i: lo + ins.length }; w.dirty = true;
    }
    // 알림은 혼자 사라진다 (화면 전체를 다시 그리지 않아 끌던 것이 끊기지 않게)
    function toast(msg) { os.toastMsg = msg; api.after(1900, () => { if (os.toastMsg === msg) { os.toastMsg = null; const t = root.querySelector('.k-toast'); if (t) t.remove(); } }); }
    os.toast = toast;

    /* ---------- 단축키 ---------- */
    function shortcut(name) {
      const t = top(), w = t && wins[t];
      if (name === 'Ctrl+C' || name === 'Ctrl+X') {
        const cut = name === 'Ctrl+X';
        if (t === 'explorer') {
          const names = [...os.fsel].filter(n => fs[w.folder].includes(n));
          if (!names.length) { api.tip('먼저 파일을 골라요. 모두 고르려면 Ctrl + A!'); return; }
          os.clip = { type: 'files', names, from: w.folder, cut };
          toast(`📋 파일 ${names.length}개를 ${cut ? '잘라' : '복사해'} 두었어요 (아직 눈에는 안 보여요)`);
        } else if (w && w.sel && selText(w).trim()) {
          os.clip = { type: 'text', text: selText(w).trim() };
          if (cut && t === 'note') noteReplace(w, '');
          toast(`📋 글자를 ${cut ? '잘라' : '복사해'} 두었어요 (아직 눈에는 안 보여요)`);
        } else { api.tip(`${cut ? '잘라 낼' : '복사할'} 것을 먼저 골라요. 글자는 끌어서 파랗게!`); return; }
        on('copy', { cut, clip: os.clip });
      } else if (name === 'Ctrl+V') {
        const c = os.clip;
        if (!c) { api.tip('복사한 게 없어요. 먼저 Ctrl + C (또는 Ctrl + X)!'); return; }
        if (c.type === 'files') {
          if (t !== 'explorer') { api.tip('파일은 파일 탐색기의 폴더 안에 붙여 넣어요.'); return; }
          if (w.folder === c.from) { api.tip('같은 폴더예요. 옮겨 갈 폴더를 먼저 열어요.'); return; }
          if (w.folder === 'trash') { api.tip('휴지통에는 붙여 넣지 않아요.'); return; }
          c.names.forEach(n => { if (!fs[w.folder].includes(n)) fs[w.folder].push(n); });
          if (c.cut) { fs[c.from] = fs[c.from].filter(n => !c.names.includes(n)); os.clip = null; }
          os.fsel = new Set(c.names);
          on('pasteFiles', { to: w.folder, clip: c });
        } else if (t === 'browser' && w.board) {
          if (!w.boardFocus) { api.tip('붙여 넣을 칸을 먼저 눌러요.'); return; }
          if (c.type !== 'image') { api.tip('여기엔 화면 사진을 붙여 넣어요.'); return; }
          w.boardImg = c; on('pasteImg', c);
        } else if (t === 'note') {
          if (c.type !== 'text') { api.tip('메모장에는 사진을 붙일 수 없어요. 게시판 글쓰기 칸에 붙여요.'); return; }
          noteReplace(w, c.text);
          on('paste', { into: 'note', clip: c });
        } else { api.tip('여기에는 붙여 넣을 수 없어요. 붙여 넣을 창을 먼저 눌러요.'); return; }
      } else if (name === 'Ctrl+Z') {
        if (t === 'note' && w.undo && w.undo.length) { w.text = w.undo.pop(); w.sel = null; w.caret = null; w.dirty = true; on('undo', w.undo.length); }
        else { api.tip('되돌릴 게 없어요.'); return; }
      } else if (name === 'Ctrl+A') {
        if (t === 'explorer' && w.folder !== 'trash') { os.fsel = new Set(fs[w.folder]); on('selectAll', 'files'); }
        else if (t === 'note') { const n = (w.text || '').length; if (n) w.sel = { key: 'note', a: 0, b: n }; on('selectAll', 'note'); }
        else if (t === 'browser' && w.quote != null) { w.sel = { key: 'quote', a: 0, b: w.quote.length }; on('selectAll', 'quote'); }
        else { api.tip('여기서는 모두 고를 게 없어요.'); return; }
      } else if (name === 'Ctrl+S') {
        if (t !== 'note') { api.tip('저장할 글이 있는 창(메모장)을 먼저 눌러요.'); return; }
        if (w.file && w.saved) { w.dirty = false; toast('💾 저장했어요!'); on('saved', { folder: w.saved, name: w.file, key: true }); }
        else { os.dlg = { folder: spec.saveDefault || 'docs', name: spec.saveName || '제목 없음.txt' }; on('dialog'); }
      } else if (name === 'Win+D') {
        const vis = order.filter(id => !wins[id].min);
        if (vis.length) { os.peek = vis; vis.forEach(id => { wins[id].min = true; }); on('showDesktop'); }
        else if (os.peek) { os.peek.forEach(id => { if (wins[id]) wins[id].min = false; }); os.peek = null; on('restoreAll'); }
      } else if (/^Win\+[←→↑↓]$/.test(name)) {
        if (!w || w.full) { api.tip('먼저 옮길 창을 눌러 맨 앞으로 가져와요.'); return; }
        const a = name.slice(-1);
        if (a === '←' || a === '→') {
          const sd = a === '←' ? 'L' : 'R', op = sd === 'L' ? 'R' : 'L';
          w.max = false; w.snap = w.snap === op ? null : sd;
          on('snap', { id: t, side: w.snap, key: true });
        } else if (a === '↑') { if (!w.max) { w.max = true; on('max', t); } }
        else if (w.max) { w.max = false; on('unmax', t); }
        else if (w.snap) { w.snap = null; on('snap', { id: t, side: null, key: true }); }
        else { w.min = true; on('min', t); }
      } else if (name === 'Win+Shift+S') {
        os.snip = { a: null, b: null }; on('snipStart');
      } else if (name === 'Esc') {
        if (os.snip) { os.snip = null; api.tip('화면 캡처를 그만뒀어요.'); }
        else if (os.switcher) { os.switcher = null; os.mods.alt = false; paintMods(); }
      } else if (name === 'Backspace' || name === 'Delete') {
        if (t === 'note') {
          if (w.sel) noteReplace(w, '');
          else { const c = Math.min((w.text || '').length, w.caret && w.caret.key === 'note' ? w.caret.i : (w.text || '').length); if (name === 'Backspace' && c > 0) { w.sel = { key: 'note', a: c - 1, b: c }; noteReplace(w, ''); } else return; }
          on('delete', 'text');
        }
      } else if (/^[A-Z]$/.test(name) || name === 'Tab') {
        api.tip(`${name} 키만 누르면 단축키가 아니에요. Ctrl(또는 Alt·Win)을 먼저 누른 채로 눌러요.`);
        on('plainKey', name);
      } else if (name.includes('+')) api.tip(`${name.replace(/\+/g, ' + ')} 은(는) 이번 출동에서 쓰지 않아요.`);
    }

    /* Alt + Tab: Alt 를 누른 채 Tab 을 누를 때마다 다음 창, Alt 를 놓으면 그 창으로 */
    function altTab() {
      if (!os.switcher) {
        const list = order.slice().reverse();
        if (list.length < 2) { api.tip('바꿀 창이 하나뿐이에요.'); return; }
        os.switcher = { list, i: 1 };
      } else os.switcher.i = (os.switcher.i + 1) % os.switcher.list.length;
      on('switching', os.switcher.list[os.switcher.i]);
    }
    function pickSwitch(id) {
      const sw = os.switcher; if (!sw) return;
      const pick = id || sw.list[sw.i];
      os.switcher = null; os.mods.alt = false; paintMods();
      if (wins[pick]) { wins[pick].min = false; focus(pick); }
      on('switch', pick); after();
    }
    function drawSwitcher() {
      const sw = os.switcher;
      const box = div('k-switch', `<div class="k-switch-cap">Alt 를 누른 채 Tab 으로 고르고, Alt 를 놓으면 그 창으로!</div><div class="k-switch-row">${sw.list.map((id, i) => {
        const w = wins[id], nm = id === 'explorer' ? FOLDER[w.folder][1] : id === 'note' ? (w.file || '메모장') : (w.title || APP[id][1]);
        return `<div class="k-sw${i === sw.i ? ' on' : ''}" data-k="sw-${id}" data-id="${id}"><b>${APP[id][0]}</b><span>${esc(nm)}</span></div>`; }).join('')}</div>`, root);
      box.querySelectorAll('[data-id]').forEach(c => c.addEventListener('pointerdown', (e) => { if (e.button === 0) { e.stopPropagation(); pickSwitch(c.dataset.id); } }));
    }

    /* Win + Shift + S: 화면을 끌어서 네모로 찍는다 */
    function drawSnip() {
      const ov = div('k-snip', '<div class="k-snipbar">✂️ 찍을 곳을 <b>끌어서</b> 네모로 골라요</div><div class="k-sniprect"></div>', root);
      const e = wins.err;
      if (e && !e.min) {
        div('k-snipa', '', ov).dataset.k = 'snip-a'; div('k-snipa', '', ov).dataset.k = 'snip-b';
        const [a, b] = ov.querySelectorAll('.k-snipa');
        a.style.left = (e.x - 10) + 'px'; a.style.top = (e.y - 10) + 'px'; b.style.left = (e.x + e.w + 10) + 'px'; b.style.top = (e.y + e.h + 10) + 'px';
      }
      if (os.snip.a) snipPaint();
      ov.addEventListener('pointerdown', (ev) => { if (ev.button !== 0) return; ev.stopPropagation(); os.snip.a = os.snip.b = snipPt(ev); snipPaint(); trackDrag(); });
    }
    const snipPt = (ev) => { const [x, y] = localXY(ev); return [Math.max(0, Math.min(W, x)), Math.max(0, Math.min(rootH, y))]; };
    const snipBox = () => { const [x1, y1] = os.snip.a, [x2, y2] = os.snip.b; return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }; };
    function snipPaint() { const rect = root.querySelector('.k-sniprect'); if (!rect) return; const r = snipBox(); Object.assign(rect.style, { display: 'block', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); }
    function snipMove(ev) { os.snip.b = snipPt(ev); snipPaint(); }
    function snipEnd(ev) {
      if (ev && ev.clientX != null) os.snip.b = snipPt(ev);
      const r = snipBox(), e = wins.err; os.snip = null;
      if (r.w < 30 || r.h < 30) { api.tip('너무 작게 찍혔어요. 다시 Win + Shift + S 하고 넓게 끌어요.'); after(); return; }
      let ok = false;
      if (e && !e.min) { const ix = Math.max(0, Math.min(r.x + r.w, e.x + e.w) - Math.max(r.x, e.x)), iy = Math.max(0, Math.min(r.y + r.h, e.y + e.h) - Math.max(r.y, e.y)); ok = ix * iy >= e.w * e.h * 0.7; }
      os.clip = { type: 'image', ok };
      toast('✂️ 찍었어요! 붙여 넣으면(Ctrl + V) 사진이 나와요');
      on('snipped', ok); after();
    }

    /* ---------- 화면 키보드 ---------- */
    let kb = null, lastReal = 0;
    function paintMods() { if (!kb) return; Object.keys(MOD).forEach(c => { if (kb[c]) kb[c].classList.toggle('on', !!os.mods[MOD[c]]); }); }
    function showNow(txt) { const n = api.screen.querySelector('[data-k=kb-now]'); if (n) n.innerHTML = txt; }
    const modsNow = () => { const m = os.mods, l = [m.ctrl && 'Ctrl', m.win && 'Win', m.alt && 'Alt', m.shift && 'Shift'].filter(Boolean); return l.length ? `<b>${l.join(' + ')}</b> + <span class="k-q">?</span>` : '화면 키보드'; };
    function press(code, ev) {
      if (os.stopped) return;
      const m = MOD[code];
      if (m) {
        if (ev) {
          if (m !== 'alt' && m !== 'win') return;
          if (keysLocked()) { ev.preventDefault(); showNow(`<b>${m === 'win' ? 'Win' : 'Alt'}</b> + <span class="k-q">?</span>`); return; }
          os.realAt = performance.now();
          if (performance.now() - lastReal > 4000) { lastReal = performance.now(); api.tip(`진짜 키보드의 Alt·Win 은 진짜 컴퓨터가 먼저 가져가요(진짜 창이 바뀌어요!). ${CAN_LOCK ? '<b>⛶ 진짜 키로 연습</b>을 누르면 전체 화면에서 진짜 키도 돼요. 아니면' : '이번엔'} 아래 화면 키보드를 눌러요.`); }
          return;
        }
        os.mods[m] = !os.mods[m];
        if (m === 'alt' && !os.mods.alt && os.switcher) { pickSwitch(); showNow(modsNow()); return; }
        paintMods(); showNow(modsNow()); api.touch(); on('mod', m); api.refreshHint(); return;
      }
      const k = { ctrl: os.mods.ctrl || !!(ev && ev.ctrlKey), alt: os.mods.alt || !!(ev && ev.altKey), shift: os.mods.shift || !!(ev && ev.shiftKey), win: os.mods.win || !!(ev && ev.metaKey) };
      if (ev && (k.ctrl || k.alt || k.win)) ev.preventDefault();
      const name = [k.ctrl && 'Ctrl', k.win && 'Win', k.alt && 'Alt', k.shift && 'Shift', keyName(code)].filter(Boolean).join('+');
      if (ev && !k.ctrl && !k.alt && !k.win && !/^Key[A-Z]$|^Tab$|^Escape$|^Backspace$|^Delete$/.test(code)) return;
      api.touch();
      showNow(`<b>${name.replace(/\+/g, ' + ')}</b>`);
      if (k.alt && code === 'Tab') { altTab(); after(); return; }
      os.mods.ctrl = os.mods.shift = os.mods.win = false; if (!os.switcher) os.mods.alt = false; paintMods();
      shortcut(name);
      on('key', name);
      after();
    }
    os.press = press; os.pickSwitch = () => pickSwitch(); os.showNow = showNow;
    function buildKeys() {
      const pan = div('k-kbpanel', `<div class="k-kbinfo"><div class="k-kbnow" data-k="kb-now">화면 키보드</div>
        <div class="k-kbtip">Ctrl·Win·Alt·Shift 는 누르면 <b class="k-on">켜진 채</b> 기다려요.<br>진짜 키보드는 <b>누른 채</b> 글자 키!</div>
        ${CAN_LOCK ? '<b class="k-full" data-k="kb-full"></b>' : ''}</div>`, api.screen);
      const fb = pan.querySelector('.k-full');
      if (fb) { paintFull(fb); fb.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); if (keysLocked()) document.exitFullscreen(); else lockKeys(os); }); }
      kb = api.keyboard(pan, KU, W - 15 * KU - 12, 8, KROWS);
      realOS = os;
      Object.keys(kb).forEach(c => {
        kb[c].dataset.k = 'key-' + c;
        kb[c].addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); kb[c].classList.add('press'); setTimeout(() => kb[c].classList.remove('press'), 200); press(c, null); });
      });
      api.onKey((e) => {
        if (e.repeat || (e.target && e.target.tagName === 'INPUT')) return;
        const code = e.code || (/^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : ['Tab', 'Escape', 'Backspace', 'Delete'].includes(e.key) ? e.key : '');
        if (code) press(code, e);
      });
    }

    if (spec.setup) spec.setup(os);
    api.goal(spec.goal(os));
    api.setHint(() => { const k = spec.hint && spec.hint(os); return k ? [].concat(k).map(x => api.screen.querySelector(`[data-k="${x}"]`)) : null; });
    if (spec.kb) buildKeys();
    render();
    return os;
  }

  /* 진짜 Win·Alt 키 연습: 크롬·엣지 같은 브라우저는 '전체 화면 + 키보드 잠금'일 때만
     Win·Alt+Tab 을 운영체제보다 먼저 웹페이지에 넘겨 준다. (Ctrl+Alt+Del 처럼 끝내 못 받는 키도 있다)
     나갈 때는 Esc 를 꾹 누른다. */
  const CAN_LOCK = !!(navigator.keyboard && navigator.keyboard.lock && document.documentElement.requestFullscreen);
  let lockOn = false;
  const keysLocked = () => lockOn && !!document.fullscreenElement;
  const realSub = () => keysLocked() ? '진짜 키보드로 눌러도 돼요 (전체 화면)' : CAN_LOCK ? '아래 화면 키보드로 · 또는 ⛶ 진짜 키로 연습' : '아래 화면 키보드로 눌러요';
  function paintFull(b) {
    if (!b) return;
    const on = keysLocked();
    b.classList.toggle('on', on);
    b.innerHTML = on ? '✅ 진짜 Win·Alt 키도 돼요 <small>나가기: Esc 꾹</small>' : '⛶ 진짜 Win·Alt 키로 연습 <small>(전체 화면)</small>';
  }
  async function lockKeys(os) {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await navigator.keyboard.lock();
      lockOn = true;
      os.api.tip('이제 진짜 키보드의 Win·Alt 도 게임 속 화면이 받아요! 끝나면 Esc 를 꾹 눌러 전체 화면에서 나가요.');
    } catch (err) {
      lockOn = false;
      os.api.tip('이 브라우저에서는 진짜 Win·Alt 키를 받을 수 없어요. 아래 화면 키보드로 연습해요.');
    }
    paintFull(document.querySelector('#drill-screen [data-k=kb-full]'));
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && lockOn) { lockOn = false; try { navigator.keyboard.unlock(); } catch (e) { /* 이미 풀림 */ } }
    paintFull(document.querySelector('#drill-screen [data-k=kb-full]'));
  });
  // Alt 를 놓으면 고른 창으로 (Alt + Tab). 진짜 키보드는 keyup 으로만 알 수 있다
  window.addEventListener('keyup', (e) => {
    const o = liveOS(); if (!o || (e.key !== 'Alt' && e.code !== 'AltLeft' && e.code !== 'AltRight')) return;
    e.preventDefault();
    if (o.switcher) o.pickSwitch(); else if (keysLocked()) o.showNow('화면 키보드');
  }, true);

  /* 진짜 키보드의 Win·Alt 조합은 운영체제가 먼저 가져가 게임 창이 가려질 수 있다.
     그 직후 창이 포커스를 잃었다가 돌아오면, 무슨 일이 있었는지 알려 준다. */
  let realOS = null;
  const liveOS = () => realOS && realOS.root.isConnected && !realOS.stopped ? realOS : null;
  window.addEventListener('blur', () => { const o = liveOS(); if (o && o.realAt && performance.now() - o.realAt < 1500) o.leftByKey = true; });
  window.addEventListener('focus', () => {
    const o = liveOS(); if (!o || !o.leftByKey) return;
    o.leftByKey = false;
    o.api.tip(`방금 진짜 컴퓨터의 화면이 바뀌었죠? 그게 바로 그 단축키가 하는 일이에요! 게임 속 화면에서 하려면 ${CAN_LOCK ? '<b>⛶ 진짜 키로 연습</b>(전체 화면)을 누르거나 ' : ''}아래 화면 키보드를 눌러요.`);
  });
  const deskDrill = (spec) => (api) => makeOS(api, spec);
  const D = T.DRILLS;
  const NOTE = (file, text, o) => Object.assign({ file, text, saved: 'docs', x: 150, y: 50, w: 470, h: 300 }, o);
  const stepLine = (done, n, html) => `${done ? '✅' : n} ${html}`;

  // 1. 사라진 창 = 최소화 (W1)
  D.winMin = deskDrill({
    setup(os) {
      os.open('note', NOTE('독서 감상문.txt', '제목: 어린 왕자를 읽고\n\n어린 왕자는 자기 별의 장미를 떠나 여러 별을 여행한다.\n나는 여우가 한 말이 가장 기억에 남는다…', { min: true }));
      os.open('browser', { title: '꿈터 도서관', url: 'library.hana.kr', page: '<h4>📚 이달의 추천 책</h4><p>어린 왕자 · 마당을 나온 암탉 · 아몬드</p>', x: 150, y: 24, w: 560, h: 330 });
    },
    goal: (os) => stepLine(os.wins.note && !os.wins.note.min, '1️⃣', '사라진 <b>메모장</b> 창 다시 띄우기'),
    done: (os) => os.wins.note && !os.wins.note.min && os.top() === 'note',
    okMsg: '돌아왔어요! 꺼진 게 아니라 아래로 내려가 있었어요.',
    hint: () => 'tb-note',
    on(ev, a, os) {
      if (ev === 'close' && a === 'browser') os.api.tip('브라우저를 닫아도 메모장은 안 나와요. 화면 맨 아래를 봐요.');
      if (ev === 'openApp' && a === 'explorer') os.api.tip('파일을 찾지 않아도 돼요. 창은 아래 작업 표시줄에 있어요.');
    }
  });

  // 2. 뒤에 숨은 창 (W2)
  D.winBehind = deskDrill({
    setup(os) {
      os.open('browser', { title: '찾아봐 검색', url: 'search.hana.kr', page: '<h4>🔎 화산이 폭발하는 까닭</h4><p>땅속 깊은 곳의 마그마가…</p>', x: 250, y: 90, w: 400, h: 250 });
      os.open('explorer', { folder: 'docs', x: 40, y: 14, w: 760, h: 450 });
      os.fs.docs.push('과학 보고서.hwp', '모둠 발표.txt');
    },
    goal: (os) => stepLine(os.top() === 'browser', '1️⃣', '숨은 <b>브라우저</b> 창을 맨 앞으로'),
    done: (os) => os.top() === 'browser',
    okMsg: '찾았어요! 다른 창 뒤에 숨어 있었어요.',
    hint: () => 'tb-browser'
  });

  // 3. 창 크게 = 최대화 (W3)
  D.winMax = deskDrill({
    setup(os) {
      os.open('note', NOTE('과학 보고서.txt', '1. 실험 주제: 물이 끓는 온도는 언제나 같을까?\n2. 준비물: 비커, 온도계, 알코올램프, 물\n3. 실험 과정: 물을 비커에 담고 1분마다 온도를 잰다. 처음에는 온도가 빠르게 오르다가…\n4. 알게 된 점: 물이 끓기 시작하면 온도가 더 오르지 않았다.', { x: 330, y: 150, w: 250, h: 150 }));
    },
    goal: (os) => stepLine(os.wins.note && os.wins.note.max, '1️⃣', '메모장 창을 <b>화면 가득</b> 키우기'),
    done: (os) => os.wins.note && os.wins.note.max,
    okMsg: '화면 가득 커졌어요! 글이 다 보여요.',
    hint: () => 'btn-max-note',
    on(ev, a, os) {
      if (ev === 'close' && a === 'note') os.api.wrong('✕는 창을 닫아요! 작업 표시줄의 📝 메모장을 눌러 다시 열고, ▢ 를 눌러요.');
      if (ev === 'min' && a === 'note') os.api.tip('—는 창을 아래로 내려요. 작업 표시줄에서 다시 꺼내고, 크게 하는 단추는 ▢ 예요.');
    }
  });

  // 4. 화면 밖으로 나간 창 옮기기 (W4)
  D.winDrag = deskDrill({
    setup(os) { os.open('note', NOTE('모둠 발표.txt', '모둠 발표 순서\n1. 인사\n2. 조사한 내용\n3. 느낀 점', { x: 640, y: 120, w: 420, h: 260 })); },
    goal: (os) => stepLine(os.flags.moved, '1️⃣', '<b>제목 표시줄</b>을 끌어 창을 안쪽으로') + '<br>' + stepLine(!os.wins.note, '2️⃣', '✕ 눌러 창 닫기'),
    done: (os) => !os.wins.note,
    okMsg: '창을 데려와서 닫았어요!',
    hint: (os) => os.wins.note && (os.wins.note.x + os.wins.note.w > W && !os.wins.note.max) ? 'title-note' : 'btn-close-note',
    on(ev, a, os) { if ((ev === 'move' || ev === 'max') && a === 'note') { const w = os.wins.note; if (w.max || w.x + w.w <= W) os.flags.moved = true; } }
  });

  // 5. 받은 파일은 다운로드 폴더 (W5)
  const DOWN = {
    files: { down: ['가정통신문.hwp', '과학 학습지.hwp', '체험학습 사진.png'], docs: ['독서 감상문.txt', '모둠 발표.txt'], pics: ['운동회.png'] },
    setup(os) { os.open('browser', { title: '하나중학교 누리집', url: 'school.hana.kr', page: '<h4>🏫 과학 자료실</h4><p>📎 과학 학습지.hwp <u>내려받기</u></p>', dl: '과학 학습지.hwp', x: 160, y: 40, w: 520, h: 300 }); },
    goal: (os) => stepLine(os.wins.explorer, '1️⃣', '📁 <b>파일 탐색기</b> 열기') + '<br>' + stepLine(os.flags.downSeen, '2️⃣', '받은 파일이 가는 폴더 찾기') + '<br>' + stepLine(os.flags.opened, '3️⃣', '<b>과학 학습지</b>를 두 번 눌러 열기'),
    done: (os) => os.flags.opened,
    okMsg: '학습지가 열렸어요! 받은 파일은 다운로드 폴더에 있어요.',
    hint: (os) => !os.wins.explorer || os.wins.explorer.min ? 'tb-explorer' : os.wins.explorer.folder !== 'down' ? 'side-down' : 'file-과학 학습지.hwp',
    on(ev, a, os) {
      if (ev === 'folder' && a === 'down') os.flags.downSeen = true;
      if (ev === 'folder' && a !== 'down' && a !== 'trash') os.api.tip(`${FOLDER[a][1]} 폴더에는 없어요. 인터넷에서 받은 파일은 어디로 갈까요?`);
      if (ev === 'openFile') { if (a.name === '과학 학습지.hwp') os.flags.opened = true; else os.api.tip(`그건 ‘${a.name}’이에요. 과학 학습지를 찾아요.`); }
    }
  };
  D.winDown = deskDrill(DOWN);

  // 6. 저장 위치 확인 (W6)
  D.winSave = deskDrill({
    files: { docs: ['모둠 발표.txt'], down: ['가정통신문.hwp'] },
    saveDefault: 'down', saveName: '독서 감상문.txt',
    setup(os) { os.open('note', NOTE(null, '제목: 마당을 나온 암탉을 읽고\n\n잎싹은 알을 품고 싶어서 마당을 나왔다.\n나도 하고 싶은 일이 생기면 용기를 내고 싶다.', { saved: null, x: 120, y: 40, w: 520, h: 320 })); },
    goal: (os) => stepLine(os.flags.dialog, '1️⃣', '<b>파일</b> 메뉴 → 다른 이름으로 저장') + '<br>' + stepLine(os.fs.docs.includes('독서 감상문.txt'), '2️⃣', '저장 위치를 <b>문서</b>로 바꾸고 저장'),
    done: (os) => os.fs.docs.includes('독서 감상문.txt'),
    okMsg: '문서 폴더에 저장됐어요! 저장 위치를 확인했어요.',
    hint: (os) => !os.dlg ? 'note-file' : os.dlg.folder !== 'docs' ? 'dlg-side-docs' : 'dlg-save',
    on(ev, a, os) {
      if (ev === 'dialog') os.flags.dialog = true;
      if (ev === 'saved' && a.folder !== 'docs') os.api.wrong(`‘${FOLDER[a.folder][1]}’ 폴더에 저장됐어요! 저장 창 위쪽의 저장 위치를 먼저 봐요. 파일 → 다른 이름으로 저장으로 다시 해요.`);
    }
  });

  // 7. 휴지통에서 복원 (W7)
  D.winTrash = deskDrill({
    files: { trash: [{ name: '옛날 그림.png', from: 'pics' }, { name: '수학 숙제.hwp', from: 'desktop' }] },
    goal: (os) => stepLine(os.wins.explorer && os.wins.explorer.folder === 'trash' || os.flags.back, '1️⃣', '<b>휴지통</b> 열기 (두 번 딸깍)') + '<br>' + stepLine(os.flags.back, '2️⃣', '수학 숙제 <b>복원</b>하기<div class="tr-sub">오른쪽 클릭 → 복원, 또는 바탕화면으로 끌어 놓기</div>'),
    done: (os) => os.fs.desktop.includes('수학 숙제.hwp'),
    okMsg: '복원됐어요! 바탕화면에 수학 숙제가 돌아왔어요.',
    hint: (os) => !os.wins.explorer || os.wins.explorer.folder !== 'trash' ? 'icon-trash' : 'file-수학 숙제.hwp',
    on(ev, a, os) {
      if (ev === 'restoreFile') {
        if (a.name !== '수학 숙제.hwp') os.api.tip('그건 다른 파일이에요. 수학 숙제를 복원해요.');
        else if (a.to && a.to !== 'desktop') os.api.tip(`수학 숙제가 ${FOLDER[a.to][1]}(으)로 갔어요. 원래 자리는 바탕화면! 거기로 끌어 놓아요.`);
        else os.flags.back = true;
      }
      if (ev === 'emptyTrash' || (ev === 'purge' && a === '수학 숙제.hwp')) { os.stopped = true; os.api.fail('휴지통을 비워서 수학 숙제가 영영 사라졌어요… 휴지통 안 파일은 오른쪽 클릭 → 복원!'); }
    }
  });
  // 8. 창 분할: 제목 표시줄을 화면 왼쪽·오른쪽 끝까지 끌어 반쪽씩 (W8)
  const REPORT_PAGE = '<h4>📊 우리 동네 횡단보도 조사</h4><p>신호 시간: <b>20초</b><br>건너는 데 걸린 시간(평균): <b>24초</b><br>할머니·어린이는 더 오래 걸렸어요.</p>';
  const splitOK = (os) => { const b = os.wins.browser, n = os.wins.note; return !!(b && n && !b.min && !n.min && !b.max && !n.max && b.snap && n.snap && b.snap !== n.snap); };
  D.winSnap = deskDrill({
    setup(os) {
      os.open('browser', { title: '조사 자료', url: 'data.hana.kr/road', page: REPORT_PAGE, x: 90, y: 24, w: 520, h: 330 });
      os.open('note', NOTE('조사 보고서.txt', '조사 결과:\n', { x: 300, y: 80, w: 460, h: 300 }));
    },
    goal: (os) => stepLine(splitOK(os) || !!(os.wins.browser && os.wins.browser.snap) || !!(os.wins.note && os.wins.note.snap), '1️⃣', '<b>브라우저</b> 제목 표시줄을 잡고 화면 <b>왼쪽 끝</b>까지 끌기<div class="tr-sub">끝에 닿아 반투명한 자리가 보이면 손을 떼요</div>') + '<br>' + stepLine(splitOK(os), '2️⃣', '<b>메모장</b>은 화면 <b>오른쪽 끝</b>까지 끌기'),
    done: splitOK,
    okMsg: '두 창이 반씩 나란히! 자료를 보면서 쓸 수 있어요.',
    hint(os) {
      const b = os.wins.browser, n = os.wins.note;
      if (!b.snap) return 'title-browser';
      return 'title-note';
    },
    on(ev, a, os) {
      if (ev === 'max') os.api.tip('위쪽 끝에 놓으면 화면 가득(최대화)이 돼요. ❐ 로 되돌리고, 이번엔 왼쪽·오른쪽 끝에 붙여요.');
      if (ev === 'snap' && a.side) { const o = os.wins[a.id === 'note' ? 'browser' : 'note']; if (o && o.snap === a.side) os.api.tip('두 창이 같은 쪽에 붙었어요. 하나는 반대쪽 끝으로 끌어요!'); }
      if (ev === 'move' && !os.flags.nudged) { os.flags.nudged = true; os.api.tip('조금 더! 마우스가 화면 <b>끝에 닿을 때까지</b> 끌어요.'); }
    }
  });

  /* ================= 단축키 도장 (K1~K7) ================= */
  const keyDrill = (spec) => deskDrill(Object.assign({ kb: true }, spec));
  // 다음에 눌러야 할 키: 아직 안 켠 Ctrl·Alt·Win·Shift 먼저, 그다음 글자 키
  const need = (os, mods, key) => { for (const m of mods) if (!os.mods[m]) return 'key-' + MODKEY[m]; return 'key-' + key; };
  const QUOTE = '“가장 중요한 것은 눈에 보이지 않아.”';

  // 1. 복사·붙여넣기 Ctrl+C, Ctrl+V
  D.kbCopy = keyDrill({
    setup(os) {
      os.open('note', NOTE('독서 감상문.txt', '인상 깊은 문장: ', { x: 456, y: 34, w: 372, h: 270 }));
      os.open('browser', { title: '꿈터 도서관', url: 'library.hana.kr/book/12', page: '<h4>📖 어린 왕자 — 오늘의 문장</h4>', quote: QUOTE, x: 14, y: 14, w: 430, h: 250 });
    },
    goal: (os) => stepLine(os.flags.copied, '1️⃣', '문장을 <b>끌어서</b> 고르고 <b>Ctrl + C</b> (복사)') + '<br>' + stepLine(false, '2️⃣', '메모장을 누르고 <b>Ctrl + V</b> (붙여넣기)'),
    done: (os) => os.wins.note && os.wins.note.text.includes(QUOTE),
    okMsg: '한 글자도 안 틀리고 옮겨졌어요!',
    hint(os) {
      const b = os.wins.browser;
      if (!os.flags.copied) return os.fullSel(b, 'quote') && os.top() === 'browser' ? need(os, ['ctrl'], 'KeyC') : ['quote-first', 'quote-last'];
      return os.top() !== 'note' ? 'title-note' : need(os, ['ctrl'], 'KeyV');
    },
    on(ev, a, os) {
      if (ev === 'copy') { if (a.clip.text === QUOTE) os.flags.copied = true; else os.api.tip('문장 일부만 복사됐어요. 처음 “ 부터 끝 ” 까지 끌어서 고른 뒤 다시 Ctrl + C!'); }
      if (ev === 'paste' && !os.wins.note.text.includes(QUOTE)) os.api.tip('일부만 붙었어요. Ctrl + Z 로 되돌리고, 문장 전체를 다시 복사해요.');
    }
  });

  // 2. 되돌리기 Ctrl+Z (여러 번)
  const REPORT = '1. 실험 주제: 소금물은 맹물보다 늦게 얼까?\n2. 준비물: 컵 2개, 소금, 물, 냉동실\n3. 알게 된 점: 소금물이 더 늦게 얼었다.';
  D.kbUndo = keyDrill({
    setup(os) { os.open('note', NOTE('과학 보고서.txt', 'ㅋㅋㅋㅋㅋㅋㅋㅋ', { undo: [REPORT, ''], dirty: true, x: 150, y: 24, w: 520, h: 290 })); },
    goal: (os) => stepLine(os.wins.note.text === REPORT, '1️⃣', '<b>Ctrl + Z</b> 로 지워진 글 되돌리기<div class="tr-sub">한 번에 한 걸음씩 돌아가요</div>'),
    done: (os) => os.wins.note.text === REPORT,
    okMsg: '보고서가 그대로 돌아왔어요!',
    hint: (os) => need(os, ['ctrl'], 'KeyZ'),
    on(ev, a, os) { if (ev === 'undo' && a > 0) os.api.tip('조금 돌아왔어요! 한 번 더 Ctrl + Z.'); }
  });

  // 3. 저장 Ctrl+S
  D.kbSave = keyDrill({
    setup(os) {
      os.open('note', NOTE('수행평가 보고서.txt', '우리 동네 문제 해결 보고서\n\n1. 문제: 학교 앞 횡단보도 신호가 너무 짧다.\n2. 조사: 아침 8시에 신호 시간을 재 보았다.\n3. 제안: …', { dirty: true, x: 140, y: 24, w: 540, h: 290 }));
      os.toastMsg = '🔔 컴퓨터실 수업이 곧 끝나요. 저장하세요!';
    },
    goal: (os) => stepLine(!os.wins.note.dirty, '1️⃣', '<b>Ctrl + S</b> 로 바로 저장하기<div class="tr-sub">제목 앞 * 표시 = 아직 저장 안 됨</div>'),
    done: (os) => !os.wins.note.dirty,
    okMsg: '저장 끝! 제목 앞 * 가 사라졌어요.',
    hint: (os) => need(os, ['ctrl'], 'KeyS'),
    on(ev, a, os) { if (ev === 'saved' && !a.key) os.api.tip('메뉴로도 되지만, 다음엔 Ctrl + S 한 번이면 돼요!'); }
  });

  // 4. 모두 고르고 잘라 옮기기 Ctrl+A, Ctrl+X, Ctrl+V
  const PICS = ['체험학습1.png', '체험학습2.png', '체험학습3.png', '체험학습4.png', '체험학습5.png', '체험학습6.png'];
  const MOVE = {
    files: { pics: PICS.slice(), docs: ['독서 감상문.txt'] },
    setup(os) { os.open('explorer', { folder: 'pics', x: 30, y: 10, w: 780, h: 316 }); },
    goal: (os) => stepLine(os.flags.all, '1️⃣', '사진 폴더에서 모두 고르기: <b>Ctrl + A</b><div class="tr-sub">빈 곳부터 사진을 모두 덮게 끌어도 돼요</div>') + '<br>' + stepLine(os.flags.cut, '2️⃣', '<b>Ctrl + X</b> (잘라 내기)') + '<br>' + stepLine(false, '3️⃣', '<b>USB</b> 폴더를 열고 <b>Ctrl + V</b><div class="tr-sub">모두 고른 뒤 왼쪽 USB 로 끌어 놓아도 돼요</div>'),
    done: (os) => PICS.every(n => os.fs.usb.includes(n)) && !PICS.some(n => os.fs.pics.includes(n)),
    okMsg: '사진 6장이 한 번에 USB로 옮겨졌어요!',
    hint(os) {
      const w = os.wins.explorer;
      if (!os.flags.cut) { if (w.folder !== 'pics') return 'side-pics'; return os.fsel.size === PICS.length ? need(os, ['ctrl'], 'KeyX') : need(os, ['ctrl'], 'KeyA'); }
      return w.folder !== 'usb' ? 'side-usb' : need(os, ['ctrl'], 'KeyV');
    },
    on(ev, a, os) {
      if (ev === 'selectAll') os.flags.all = true;
      if (ev === 'copy') { if (a.cut && a.clip.names.length === PICS.length) os.flags.cut = true; else if (!a.cut) os.api.tip('Ctrl + C 는 ‘복사’라 사진 폴더에도 그대로 남아요. 옮기려면 Ctrl + X!'); else os.api.tip(`사진 ${a.clip.names.length}장만 골랐어요. Ctrl + A 나 빈 곳부터 끌어서 전부 골라요.`); }
      if (ev === 'boxSelect' && a.folder === 'pics' && a.names.length && a.names.length < PICS.length) os.api.tip(`${a.names.length}장만 골랐어요. 6장을 모두 덮게 더 넓게 끌어요.`);
      if (ev === 'pasteFiles' && !a.clip.cut) os.api.tip('복사본이 생겼어요. 사진 폴더에도 남아 있으니, 옮기려면 잘라 내기(Ctrl + X)를 써요.');
      if (ev === 'dragFiles') {
        if (a.to !== 'usb') os.api.tip(`${FOLDER[a.to][1]}(으)로 옮겨졌어요. USB 로 끌어 놓아야 해요.`);
        else if (a.names.length < PICS.length && os.fs.pics.length) os.api.tip(`${a.names.length}장만 옮겼어요. 모두 고른 다음(Ctrl + A 나 끌어서) 옮기면 한 번에 옮겨져요!`);
      }
      if (ev === 'pasteFiles' && a.to !== 'usb') os.api.tip(`${FOLDER[a.to][1]} 폴더에 붙었어요! USB 폴더에 붙여야 해요.`);
    }
  };
  D.kbMove = keyDrill(MOVE);

  // 5. 바탕화면 보기 Win+D
  D.kbDesk = keyDrill({
    files: { desktop: ['수행평가.hwp', '시간표.png'], docs: ['독서 감상문.txt', '모둠 발표.txt'] },
    setup(os) {
      os.open('explorer', { folder: 'docs', x: 10, y: 8, w: 600, h: 300 });
      os.open('note', NOTE('할 일.txt', '오늘 할 일\n- 수행평가 파일 열기\n- 모둠 발표 자료 보기', { x: 60, y: 20, w: 560, h: 290 }));
      os.open('browser', { title: '하나중학교 누리집', url: 'school.hana.kr', page: '<h4>🏫 알림장</h4><p>수행평가 파일은 바탕화면에 있어요.</p>', x: 110, y: 30, w: 640, h: 296 });
    },
    goal: (os) => stepLine(os.flags.peek, '1️⃣', '<b>Win + D</b> 로 바탕화면 보기<div class="tr-sub">' + realSub() + '</div>') + '<br>' + stepLine(os.flags.opened, '2️⃣', '<b>수행평가</b>를 두 번 딸깍'),
    done: (os) => os.flags.opened,
    okMsg: '창을 하나씩 안 줄여도 바탕화면이 나왔어요!',
    hint: (os) => Object.values(os.wins).some(w => !w.min) ? need(os, ['win'], 'KeyD') : 'icon-수행평가.hwp',
    on(ev, a, os) {
      if (ev === 'showDesktop') os.flags.peek = true;
      if (ev === 'restoreAll') os.api.tip('Win + D 를 한 번 더 누르면 창이 다시 돌아와요. 바탕화면이 보일 때 수행평가를 열어요.');
      if (ev === 'openFile') { if (a.name === '수행평가.hwp') os.flags.opened = true; else os.api.tip('그건 시간표예요. 수행평가를 찾아요.'); }
      if (ev === 'min' && !os.flags.peek) os.api.tip('하나씩 줄여도 되지만, Win + D 한 번이면 모두 한꺼번에 내려가요!');
    }
  });

  // 6. 창 바꾸기 Alt+Tab
  D.kbSwitch = keyDrill({
    setup(os) {
      os.open('note', NOTE('영어 숙제.txt', 'My Dream\n\nI want to be a ...', { x: 120, y: 24, w: 520, h: 280 }));
      os.open('explorer', { folder: 'docs', x: 60, y: 14, w: 600, h: 300 });
      os.open('browser', { title: '우주 다큐 영상', full: true, video: '<div>▶ 우주 다큐멘터리<br><small>전체 화면으로 보는 중 — 화면이 꽉 차서 작업 표시줄이 안 보여요</small></div>' });
    },
    goal: (os) => stepLine(!!os.switcher || os.flags.done, '1️⃣', '<b>Alt</b> 를 누른 채 <b>Tab</b> 으로 창 고르기<div class="tr-sub">' + realSub() + '</div>') + '<br>' + stepLine(os.flags.done, '2️⃣', '<b>메모장</b>에서 Alt 를 놓기'),
    done: (os) => { const ok = os.top() === 'note'; if (ok) os.flags.done = true; return ok; },
    okMsg: '영어 숙제 창으로 왔어요!',
    hint(os) {
      if (!os.switcher) return need(os, ['alt'], 'Tab');
      return os.switcher.list[os.switcher.i] === 'note' ? 'key-AltLeft' : ['key-Tab', 'sw-note'];
    },
    on(ev, a, os) { if (ev === 'switch' && a !== 'note') os.api.tip('다른 창으로 갔어요. 다시 Alt 를 켜고 Tab 을 눌러 메모장을 골라요.'); }
  });

  // 7. 화면 캡처 Win+Shift+S → Ctrl+V
  const SNIP = {
    setup(os) {
      os.open('browser', { title: '학급 게시판', url: 'class.hana.kr/2-3/ask', page: '', board: true, x: 420, y: 10, w: 408, h: 318 });
      os.open('err', { title: '학습앱 - 오류', x: 30, y: 60, w: 360, h: 170 });
    },
    goal: (os) => stepLine(os.clip && os.clip.type === 'image' && os.clip.ok || os.flags.pasted, '1️⃣', '<b>Win + Shift + S</b> → 오류 창을 끌어서 찍기<div class="tr-sub">' + realSub() + '</div>') + '<br>' + stepLine(os.flags.pasted, '2️⃣', '글쓰기 칸을 누르고 <b>Ctrl + V</b>') + '<br>' + stepLine(os.flags.sent, '3️⃣', '<b>올리기</b>'),
    done: (os) => os.flags.sent,
    okMsg: '선생님께 오류 화면이 전달됐어요!',
    hint(os) {
      const b = os.wins.browser;
      if (os.snip) return ['snip-a', 'snip-b'];
      if (!(os.clip && os.clip.type === 'image' && os.clip.ok) && !os.flags.pasted) return need(os, ['win', 'shift'], 'KeyS');
      if (!os.flags.pasted) return b.boardFocus && os.top() === 'browser' ? need(os, ['ctrl'], 'KeyV') : 'board-box';
      return 'board-send';
    },
    on(ev, a, os) {
      if (ev === 'snipped' && !a) os.api.tip('오류 창이 다 안 찍혔어요. 다시 Win + Shift + S, 오류 창보다 조금 넓게 끌어요.');
      if (ev === 'pasteImg') { if (a.ok) os.flags.pasted = true; else os.api.tip('다른 곳 사진이 붙었어요. 오류 창을 다시 찍어 붙여요.'); }
      if (ev === 'send') {
        if (!a) os.api.tip('아직 사진을 안 붙였어요.');
        else if (!a.ok) os.api.wrong('오류 창이 아닌 사진을 올리려 했어요. 오류 창을 다시 찍어요.');
        else os.flags.sent = true;
      }
    }
  };
  D.kbSnip = keyDrill(SNIP);

  // 8. 창 분할 단축키 Win + ← / →
  D.kbSnap = keyDrill({
    setup(os) {
      os.open('browser', { title: '조사 자료', url: 'data.hana.kr/road', page: REPORT_PAGE, x: 60, y: 20, w: 520, h: 300 });
      os.open('note', NOTE('발표 대본.txt', '발표 대본\n1. 우리 동네 횡단보도 신호는 20초예요.\n', { x: 300, y: 50, w: 460, h: 270 }));
    },
    goal: (os) => stepLine(!!os.wins.note.snap || splitOK(os), '1️⃣', '맨 앞 <b>메모장</b>에서 <b>Win + →</b> (오른쪽 반쪽)<div class="tr-sub">' + realSub() + '</div>') + '<br>' + stepLine(splitOK(os), '2️⃣', '<b>브라우저</b>를 눌러 앞으로 → <b>Win + ←</b> (왼쪽 반쪽)'),
    done: splitOK,
    okMsg: '단축키 두 번으로 창 분할 끝!',
    hint(os) {
      const b = os.wins.browser, n = os.wins.note;
      if (!n.snap) return os.top() === 'note' ? need(os, ['win'], 'ArrowRight') : 'title-note';
      const k = n.snap === 'R' ? 'ArrowLeft' : 'ArrowRight';
      return os.top() === 'browser' ? need(os, ['win'], k) : 'title-browser';
    },
    on(ev, a, os) {
      if (ev === 'snap' && !a.key && !os.flags.dragTip) { os.flags.dragTip = true; os.api.tip('끌어서 붙여도 돼요! 그래도 이번엔 <b>Win + 방향키</b>도 써 봐요.'); }
      if (ev === 'snap' && a.side) { const o = os.wins[a.id === 'note' ? 'browser' : 'note']; if (o && o.snap === a.side) os.api.tip('두 창이 같은 쪽이에요. 다른 창을 앞으로 가져와 반대쪽 방향키!'); }
      if (ev === 'min') os.api.tip('Win + ↓ 는 창을 아래로 내려요. 작업 표시줄 단추로 다시 띄워요.');
      if (ev === 'max') os.api.tip('Win + ↑ 는 화면 가득(최대화)! 반쪽은 ← 와 → 예요. Win + ↓ 로 되돌려요.');
    }
  });
  /* ================= 종합 출동: 복합 사건의 화면 속 부분 =================
     본체·선을 고친 뒤 이어지는 화면 속 일. 할 일 목록은 보여 주지 않는다 (사건 수첩은 출동 쪽에서 그린다).
     어디까지 했는지는 os.flags 로 남기고, 출동 데이터(missions.js)의 steps 가 그것을 읽는다. */
  const CASE_GOAL = () => '<div class="tr-sub">할 일 목록은 없어요. 친구의 말과 🧩 사건 수첩을 보고 스스로 찾아요.</div>';
  const caseOf = (spec, more) => Object.assign({}, spec, { goal: CASE_GOAL }, more || {});

  // 사건 1: 오류 화면을 찍어 게시판에 올리기 (화면 캡처 + 붙여넣기)
  D.caseSnip = keyDrill(caseOf(SNIP, { okMsg: '오류 화면이 선생님께 전달됐어요!' }));

  // 사건 2: 휴지통에 간 모둠 보고서를 되살려 열기
  D.caseTrash = deskDrill({
    files: { desktop: ['시간표.png'], trash: [{ name: '옛날 그림.png', from: 'pics' }, { name: '모둠 보고서.hwp', from: 'desktop' }] },
    goal: CASE_GOAL,
    done: (os) => os.flags.opened,
    okMsg: '모둠 보고서가 돌아왔어요!',
    hint: (os) => !os.fs.desktop.includes('모둠 보고서.hwp')
      ? (!os.wins.explorer || os.wins.explorer.folder !== 'trash' ? 'icon-trash' : 'file-모둠 보고서.hwp')
      : (os.wins.explorer && !os.wins.explorer.min ? 'btn-min-explorer' : 'icon-모둠 보고서.hwp'),
    on(ev, a, os) {
      if (ev === 'restoreFile') {
        if (a.name !== '모둠 보고서.hwp') os.api.tip('그건 다른 파일이에요. 모둠 보고서를 찾아요.');
        else if (a.to && a.to !== 'desktop') os.api.tip(`보고서가 ${FOLDER[a.to][1]}(으)로 갔어요. 원래 자리는 바탕화면이에요.`);
        else os.flags.back = true;
      }
      if (ev === 'openFile') { if (a.name === '모둠 보고서.hwp') os.flags.opened = true; else os.api.tip(`그건 ‘${a.name}’이에요. 모둠 보고서를 찾아요.`); }
      if (ev === 'emptyTrash' || (ev === 'purge' && a === '모둠 보고서.hwp')) { os.stopped = true; os.api.fail('휴지통을 비워서 모둠 보고서가 영영 사라졌어요… 휴지통 안 파일은 오른쪽 클릭 → 복원!'); }
    }
  });

  // 사건 3: 받은 학습지 찾아 열기 (다운로드 폴더)
  D.caseDown = deskDrill(caseOf(DOWN, { okMsg: '학습지가 열렸어요!' }));

  // 사건 5: 사진 6장을 한꺼번에 USB로 (모두 고르기 + 잘라 내기·붙여넣기 또는 끌어 놓기)
  D.caseMove = keyDrill(caseOf(MOVE, { okMsg: '사진 6장이 한꺼번에 USB로 옮겨졌어요!' }));

  // 사건 4: 자료를 보며 쓰기 — 창 나누기 + 복사·붙여넣기 + 저장
  const CASE_QUOTE = '“신호 시간을 30초로 늘리면 모두 안전하게 건널 수 있다.”';
  D.caseResearch = keyDrill({
    setup(os) {
      os.open('browser', { title: '조사 자료', url: 'data.hana.kr/road', page: REPORT_PAGE, quote: CASE_QUOTE, x: 60, y: 14, w: 520, h: 300 });
      os.open('note', NOTE('조사 보고서.txt', '조사 보고서\n제안: ', { x: 300, y: 44, w: 460, h: 270 }));
    },
    goal: CASE_GOAL,
    done: (os) => splitOK(os) && os.wins.note.text.includes(CASE_QUOTE) && !os.wins.note.dirty,
    okMsg: '자료를 보며 쓰고, 저장까지 끝!',
    hint(os) {
      const b = os.wins.browser, n = os.wins.note;
      if (!splitOK(os)) {
        if (!n.snap) return os.top() === 'note' ? need(os, ['win'], 'ArrowRight') : 'title-note';
        return os.top() === 'browser' ? need(os, ['win'], n.snap === 'R' ? 'ArrowLeft' : 'ArrowRight') : 'title-browser';
      }
      if (!n.text.includes(CASE_QUOTE)) {
        if (!(os.clip && os.clip.text === CASE_QUOTE)) return os.fullSel(b, 'quote') && os.top() === 'browser' ? need(os, ['ctrl'], 'KeyC') : ['quote-first', 'quote-last'];
        return os.top() !== 'note' ? 'title-note' : need(os, ['ctrl'], 'KeyV');
      }
      return os.top() !== 'note' ? 'title-note' : need(os, ['ctrl'], 'KeyS');
    },
    on(ev, a, os) {
      if (ev === 'copy' && a.clip.text !== CASE_QUOTE && a.clip.type === 'text') os.api.tip('문장 일부만 복사됐어요. 처음 “ 부터 끝 ” 까지 끌어서 고른 뒤 다시 Ctrl + C!');
      if (ev === 'paste' && !os.wins.note.text.includes(CASE_QUOTE)) os.api.tip('일부만 붙었어요. Ctrl + Z 로 되돌리고, 문장 전체를 다시 복사해요.');
      if (ev === 'snap' && a.side) { const o = os.wins[a.id === 'note' ? 'browser' : 'note']; if (o && o.snap === a.side) os.api.tip('두 창이 같은 쪽이에요. 다른 창을 앞으로 가져와 반대쪽으로!'); }
    }
  });
})();
