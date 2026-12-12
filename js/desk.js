/* 창·파일실: 크게 본 화면 속 작은 운영체제 (마우스만 쓴다. 단축키는 단축키 도장에서)
   규칙 (design/rules.md 의 W1~W7)
   W1 최소화(—)는 창을 끄는 게 아니라 작업 표시줄로 내려 두는 것. 작업 표시줄 단추를 누르면 돌아온다. 끄는 것은 ✕.
   W2 창은 겹친다. 맨 앞 창만 다 보인다. 작업 표시줄 단추를 누르면 그 창이 맨 앞으로 온다.
   W3 최대화(▢)는 화면 가득, 다시 누르면(❐) 원래 크기. 제목 표시줄을 두 번 눌러도 같다.
   W4 창은 맨 위 제목 표시줄을 잡고 끌어 옮긴다.
   W5 인터넷에서 받은 파일은 보통 '다운로드' 폴더로 간다.
   W6 저장 창에서 저장 위치(폴더)와 파일 이름을 확인하고 저장한다. 처음 저장할 때는 '저장'도 저장 창을 연다.
   W7 지운 파일은 휴지통에 남는다. 복원하면 원래 자리로 간다. 휴지통을 비우면 되살릴 수 없다.
   시범(수리 맡기기)이 가짜 마우스 신호로도 움직일 수 있게, 모든 입력은 pointerdown·pointermove·pointerup·contextmenu 로만 받는다. */
(function () {
  'use strict';
  const T = window.TRAIN;
  const { div, DBL_MS, W, H } = T.h;
  const TB = 42, WH = H - TB;        // 작업 표시줄 높이, 창이 쓸 수 있는 높이
  const FOLDER = { desktop: ['🖥️', '바탕화면'], docs: ['📄', '문서'], down: ['⬇️', '다운로드'], pics: ['🖼️', '사진'], usb: ['💾', 'USB (E:)'], trash: ['🗑️', '휴지통'] };
  const SIDE = ['desktop', 'docs', 'down', 'pics', 'usb'];
  const APP = { explorer: ['📁', '파일 탐색기'], browser: ['🧭', '브라우저'], note: ['📝', '메모장'] };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ficon = (n) => /\.hwp$/.test(n) ? '<i class="ic-file hwp">HWP</i>' : /\.png$/.test(n) ? '<i class="ic-file png">PNG</i>' : '<i class="ic-file">TXT</i>';

  /* 작은 운영체제 한 벌. spec.on(ev, arg, os) 로 출동이 일을 듣고, spec.done(os) 가 참이면 해결. */
  function makeOS(api, spec) {
    const fs = Object.assign({ desktop: [], docs: [], down: [], pics: [], usb: [], trash: [] }, JSON.parse(JSON.stringify(spec.files || {})));
    const wins = {}, closed = {};
    let order = [], menu = null, last = { key: null, t: 0 }, drag = null, sel = null;
    const root = div('d-desk k-desk', null, api.screen);
    const os = { fs, wins, api, root, dlg: null, flags: {} };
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
      menu.style.left = Math.min(x, W - 200) + 'px'; menu.style.top = Math.min(y, WH - items.length * 36) + 'px';
      return menu;
    }
    const localXY = (e) => { const r = api.screen.getBoundingClientRect(), sc = scale(); return [(e.clientX - r.left) / sc - 14, (e.clientY - r.top) / sc - 14]; };

    // 끌기: 제목 표시줄을 잡고 움직인다 (W4)
    root.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const w = wins[drag.id]; if (!w) return;
      const sc = scale();
      w.x = Math.max(-(w.w - 90), Math.min(W - 90, drag.x + (e.clientX - drag.sx) / sc));
      w.y = Math.max(0, Math.min(WH - 34, drag.y + (e.clientY - drag.sy) / sc));
      const el = root.querySelector(`[data-k="win-${drag.id}"]`); // 앞으로 가져오며 다시 그려졌을 수 있다
      if (el) { el.style.left = w.x + 'px'; el.style.top = w.y + 'px'; }
      drag.moved = true;
    });
    root.addEventListener('pointerup', () => { if (!drag) return; const d = drag; drag = null; if (d.moved) { on('move', d.id); after(); } });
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
        if (w.max) { el.style.left = '0px'; el.style.top = '0px'; el.style.width = W + 'px'; el.style.height = WH + 'px'; }
        else { el.style.left = w.x + 'px'; el.style.top = w.y + 'px'; el.style.width = w.w + 'px'; el.style.height = w.h + 'px'; }
        el.style.zIndex = 10 + zi;
        const title = id === 'explorer' ? FOLDER[w.folder][1] : id === 'note' ? `${w.file || '제목 없음'} - 메모장` : (w.title || '브라우저');
        el.innerHTML = `<div class="d-win-title" data-k="title-${id}"><span>${(id === 'explorer' ? FOLDER[w.folder][0] : APP[id][0])} ${esc(title)}</span>
          <span class="d-win-btns"><b data-w="min" data-k="btn-min-${id}" title="최소화">—</b><b data-w="max" data-k="btn-max-${id}" title="${w.max ? '이전 크기로' : '최대화'}">${w.max ? '❐' : '▢'}</b><b data-w="close" class="x" data-k="btn-close-${id}" title="닫기">✕</b></span></div>
          <div class="k-body">${body(w)}</div>`;
        el.addEventListener('pointerdown', (e) => { if (e.button === 0 && top() !== id && !e.target.closest('[data-w]')) { focus(id); on('front', id); after(); } });
        const tt = el.querySelector('.d-win-title');
        tt.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 || e.target.closest('[data-w]')) return;
          tapTwice('title-' + id, () => { if (!w.max) drag = { id, sx: e.clientX, sy: e.clientY, x: w.x, y: w.y, moved: false }; }, () => { drag = null; winAct(id, 'max'); });
        });
        el.querySelectorAll('[data-w]').forEach(b => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.button === 0) winAct(id, b.dataset.w); }));
        wire(el, w);
      });
      // 저장 창 (W6)
      if (os.dlg) drawDialog();
      // 작업 표시줄
      const tb = div('d-taskbar k-taskbar', `<span class="d-start" data-k="start"><i></i>시작</span>
        <span class="k-apps">${(spec.pinned || ['explorer', 'browser', 'note']).map(id => `<b class="k-app${wins[id] ? ' run' : ''}${top() === id ? ' on' : ''}" data-k="tb-${id}" title="${APP[id][1]}">${APP[id][0]}<small>${APP[id][1]}</small></b>`).join('')}</span>
        <span class="d-clock">🔊 3:20</span>`, root);
      tb.querySelectorAll('.k-app').forEach(b => b.addEventListener('pointerdown', (e) => { if (e.button === 0) taskbar(b.dataset.k.slice(3)); }));
      tb.querySelector('.d-start').addEventListener('pointerdown', (e) => { if (e.button === 0) api.tip('이번 출동은 시작 단추 없이도 돼요. 화면 아래 작업 표시줄과 창을 살펴봐요.'); });
    }

    function body(w) {
      if (w.id === 'note') {
        return `<div class="k-menubar"><span data-k="note-file" data-mb="file">파일</span><span data-mb="edit">편집</span><span data-mb="view">보기</span></div><div class="k-text">${esc(w.text || '')}</div>`;
      }
      if (w.id === 'browser') {
        return `<div class="k-addr">🔒 ${esc(w.url || '')}</div><div class="k-page">${w.page || ''}</div>${w.dl ? `<div class="k-dlbar">⬇️ <b>${esc(w.dl)}</b> 다운로드 완료</div>` : ''}`;
      }
      const f = w.folder, list = f === 'trash' ? fs.trash : fs[f].map(name => ({ name }));
      return `<div class="k-exp"><div class="k-side">${SIDE.map(s => `<div class="k-side-i${f === s ? ' on' : ''}" data-k="side-${s}" data-f="${s}">${FOLDER[s][0]} ${FOLDER[s][1]}</div>`).join('')}
          <div class="k-side-i${f === 'trash' ? ' on' : ''}" data-k="side-trash" data-f="trash">${FOLDER.trash[0]} ${FOLDER.trash[1]}</div></div>
        <div class="k-main"><div class="k-path">${FOLDER[f][0]} ${FOLDER[f][1]}${f === 'trash' && fs.trash.length ? '<b class="k-tbtn" data-k="trash-empty">휴지통 비우기</b>' : ''}</div>
          <div class="k-list">${list.length ? list.map(x => `<div class="k-file${sel === 'file-' + x.name ? ' sel' : ''}" data-k="file-${esc(x.name)}" data-n="${esc(x.name)}">${ficon(x.name)}<span>${esc(x.name)}</span>${x.from ? `<em>원래 위치: ${FOLDER[x.from][1]}</em>` : ''}</div>`).join('') : '<div class="k-empty">비어 있어요</div>'}</div></div></div>`;
    }

    function wire(el, w) {
      if (w.id === 'note') {
        el.querySelectorAll('[data-mb]').forEach(m => m.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          if (m.dataset.mb !== 'file') { api.tip('저장은 ‘파일’ 메뉴에 있어요.'); return; }
          const r = m.getBoundingClientRect(), [x, y] = localXY({ clientX: r.left, clientY: r.bottom });
          const mm = openMenu(x, y, [['new', '새로 만들기'], ['openf', '열기…'], ['save', '저장'], ['saveas', '다른 이름으로 저장…'], ['-'], ['quit', '끝내기']]);
          mm.querySelectorAll('[data-m]').forEach(it => it.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation(); if (ev.button !== 0) return;
            const k = it.dataset.m; closeMenu();
            if (k === 'save' && w.file) { on('saved', { folder: w.saved, name: w.file }); after(); }
            else if (k === 'save' || k === 'saveas') { os.dlg = { folder: spec.saveDefault || 'docs', name: w.file || spec.saveName || '제목 없음.txt' }; on('dialog'); after(); }
            else api.tip('그 메뉴가 아니에요. ‘저장’이나 ‘다른 이름으로 저장’을 찾아봐요.');
          }));
        }));
        return;
      }
      if (w.id !== 'explorer') return;
      el.querySelectorAll('[data-f]').forEach(s => s.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); w.folder = s.dataset.f; sel = null; focus('explorer'); on('folder', w.folder); after(); }));
      const empty = el.querySelector('[data-k=trash-empty]');
      if (empty) empty.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); on('emptyTrash'); if (!os.stopped) { fs.trash = []; after(); } });
      el.querySelectorAll('.k-file').forEach(n => {
        const name = n.dataset.n, inTrash = w.folder === 'trash';
        n.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          tapTwice('file-' + name, () => { sel = 'file-' + name; el.querySelectorAll('.k-file.sel').forEach(x => x.classList.remove('sel')); n.classList.add('sel'); },
            () => { if (inTrash) api.tip('휴지통 안의 파일은 바로 열 수 없어요. 오른쪽 클릭해 봐요.'); else { on('openFile', { name, folder: w.folder }); after(); } });
        });
        n.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          sel = 'file-' + name; el.querySelectorAll('.k-file.sel').forEach(x => x.classList.remove('sel')); n.classList.add('sel');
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

    if (spec.setup) spec.setup(os);
    api.goal(spec.goal(os));
    api.setHint(() => { const k = spec.hint && spec.hint(os); return k ? root.querySelector(`[data-k="${k}"]`) : null; });
    render();
    return os;
  }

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
  D.winDown = deskDrill({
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
  });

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
    goal: (os) => stepLine(os.wins.explorer && os.wins.explorer.folder === 'trash' || os.flags.back, '1️⃣', '<b>휴지통</b> 열기 (두 번 딸깍)') + '<br>' + stepLine(os.flags.back, '2️⃣', '수학 숙제 <b>복원</b>하기'),
    done: (os) => os.fs.desktop.includes('수학 숙제.hwp'),
    okMsg: '복원됐어요! 바탕화면에 수학 숙제가 돌아왔어요.',
    hint: (os) => !os.wins.explorer || os.wins.explorer.folder !== 'trash' ? 'icon-trash' : 'file-수학 숙제.hwp',
    on(ev, a, os) {
      if (ev === 'restoreFile') { if (a.name === '수학 숙제.hwp') os.flags.back = true; else os.api.tip('그건 다른 파일이에요. 수학 숙제를 복원해요.'); }
      if (ev === 'emptyTrash' || (ev === 'purge' && a === '수학 숙제.hwp')) { os.stopped = true; os.api.fail('휴지통을 비워서 수학 숙제가 영영 사라졌어요… 휴지통 안 파일은 오른쪽 클릭 → 복원!'); }
    }
  });
})();
