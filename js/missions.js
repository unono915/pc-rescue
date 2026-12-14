/* © 2026 yoonhojiji · 출동 데이터(이야기·대사·힌트·기억하기 글과 출동 구성): CC BY-NC-SA 4.0 (LICENSE-CONTENT.txt) · 판정 함수 등 코드: MIT (LICENSE-CODE.txt) */
/* 구역과 출동 데이터. 새 출동은 여기에 같은 모양으로 더하면 된다.
 * init: SIM.create 에 넘길 처음 상태 / win(st,d): 해결 조건 / hints: [일반 힌트, 콕 집는 힌트(target)]
 * loose: 바닥에 빠져 있는 선(뒤에서 보기) / good: 원래 맞는 자리(뽑으면 헛손질)
 * 종합 출동(복합 사건): steps = 사건 수첩 [{ t, sim(st,d) 또는 desk(os), hints: [알려 주기, 짚어 주기] }]
 *   then = 본체 쪽(win)을 고친 뒤 이어지는 화면 속 일 (js/desk.js 의 case…) / idle = 오래 멈췄을 때 답을 주지 않는 안내
 */
(function () {
  'use strict';

  /* 지도의 두 갈래 길: 아래 훈련소에서 출발해 하드웨어 길(오른쪽)과 PC 다루기 길(왼쪽)로 올라가고, 맨 위 종합 출동에서 만난다 */
  const ROADS = {
    hw: { name: '하드웨어 길', icon: '🔧', short: '컴퓨터 기계 살피기', sub: '컴퓨터 기계 살피기: 전원, 선 연결, 인터넷 연결', color: '#F7D9AE', arrow: '#E3A55A', tint: '#FFF4E2' },
    pc: { name: 'PC 다루기 길', icon: '🖥️', short: '화면 속 다루기', sub: '화면 속 다루기: 창과 파일, 단축키, 복붙', color: '#D6CCF2', arrow: '#9A88D6', tint: '#F3EFFF' }
  };

  const ZONES = [
    { id: 'train', road: 'base', name: '훈련소', icon: '🎯', sub: '마우스·키보드', color: '#FFD9CF', ready: true,
      desc: '출동 전 기초 훈련! 왼쪽·오른쪽 클릭, 더블클릭, 끌기, 휠, 그리고 키보드를 직접 써 봐요.' },
    { id: 'power', road: 'hw', name: '전원실', icon: '⚡', sub: '켜기·끄기', color: '#FFF0C2', ready: true,
      desc: '본체와 모니터, 멀티탭. 불빛을 살펴보고 알맞은 버튼을 눌러요.' },
    { id: 'connect', road: 'hw', name: '연결실', icon: '🔌', sub: '모니터 선·USB', color: '#DCEBFA', ready: true,
      desc: '본체 뒤로 돌아가 모니터 선, 마우스·키보드 선, 이어폰 선을 알맞은 구멍에 꽂아요.' },
    { id: 'net', road: 'hw', name: '인터넷 상황실', icon: '📶', sub: '인터넷 ≠ 와이파이', color: '#E6F5EE', ready: true,
      desc: '인터넷 ≠ 와이파이! 기기 → 랜선·와이파이 → 공유기 → 바깥 인터넷 → 사이트. 길에서 끊긴 곳을 찾고, 친구 말 속 단어를 바로잡아요.' },
    { id: 'window', road: 'pc', name: '창·파일실', icon: '🪟', sub: '창 다루기·저장', color: '#ECE6FA', ready: true,
      desc: '창이 꺼졌다고요? 숨었거나 내려갔을 뿐! 최소화·최대화·창 옮기기, 다운로드 폴더, 저장 위치, 휴지통 복원, 창 분할을 마우스로 직접 해요.' },
    { id: 'keys', road: 'pc', name: '단축키 도장', icon: '🥋', sub: 'Ctrl+C·V·Z', color: '#FFE3EC', ready: true,
      desc: '복사·붙여넣기, 되돌리기, 저장, 모두 고르기, 바탕화면 보기, 창 바꾸기, 화면 캡처, 창 분할! 아래 화면 키보드나 진짜 키보드로 단축키를 눌러요.' },
    { id: 'clip', road: 'pc', name: '복붙 연습실', icon: '📋', sub: '복사·붙여넣기 숙달', color: '#FFF3D6', ready: true,
      desc: '복사·붙여넣기를 손에 익혀요! 두 번 딸깍은 낱말, 세 번 딸깍은 한 줄, 끌기는 원하는 만큼. 고르고 Ctrl + C · X · V. 할 때마다 글이 바뀌니 여러 번 연습해요.' },
    { id: 'rush', road: 'end', name: '종합 출동', icon: '🚨', sub: '복합 사건', color: '#FFC9C0', ready: true,
      desc: '친구는 “고장났어요!” 한마디뿐인데, 문제는 하나가 아니에요. 할 일 목록 없이 직접 살펴보고, 본체·선부터 화면 속 일까지 배운 것을 모두 써서 해결해요.' }
  ];

  const desktop = (st, d) => d.screen === 'desktop';

  const MISSIONS = {
    // 훈련소: drill 은 js/train.js 의 훈련 종류. 화면 안에서 직접 해 보고 별을 받는다.
    train: [
      {
        id: 'train-1', drill: 'balloonL', mouse: true, skill: '왼쪽 클릭', student: '도윤', role: '1학년 동생', face: '🧒', faceBg: '#FFE3B8',
        call: '선배, 마우스 버튼이 두 개던데\n뭘 눌러요?', init: {}, time: 60,
        hints: [{ text: '풍선 위에 화살표를 올리고 <b>왼쪽 버튼</b>을 딸깍! 검지 손가락이 왼쪽 버튼 위에 있어요.' },
                { text: '반짝이는 풍선을 왼쪽 버튼으로 눌러 보세요.' }],
        learn: '<b>왼쪽 버튼</b>은 “이거!” 하고 <b>고르고 누를 때</b> 써요.<br>검지는 왼쪽, 중지는 오른쪽 버튼 위에 둬요.',
        thanks: '아하, 거의 다 왼쪽 버튼이구나!'
      },
      {
        id: 'train-2', drill: 'balloonLR', mouse: true, skill: '왼쪽·오른쪽', student: '서아', role: '1학년 동생', face: '👧', faceBg: '#DCEBFA',
        call: '오른쪽 버튼은 언제 눌러요?\n둘이 뭐가 달라요?', init: {}, time: 75,
        hints: [{ text: '풍선에 <b>◀ 왼쪽</b>이 적혀 있으면 왼쪽 버튼, <b>오른쪽 ▶</b>이면 오른쪽 버튼으로 눌러요.' },
                { text: '반짝이는 풍선의 글자를 읽고, 그 버튼으로 눌러 보세요. 오른쪽 버튼은 중지 손가락!' }],
        learn: '왼쪽 = <b>고르기·누르기</b>, 오른쪽 = <b>메뉴 열기</b>.<br>오른쪽 버튼을 누르면 “여기서 뭘 할까?” 메뉴가 떠요.',
        thanks: '오른쪽은 메뉴! 이제 안 헷갈려요.'
      },
      {
        id: 'train-3', drill: 'dblclick', mouse: true, skill: '더블클릭', student: '하준', role: '같은 반 친구', face: '🧑‍🎓', faceBg: '#E6F5EE',
        call: '숙제 폴더를 눌렀는데\n파랗게만 되고 안 열려요!', init: {}, time: 75,
        hints: [{ text: '폴더는 <b>왼쪽 버튼을 빠르게 두 번</b> 눌러야 열려요. 딸깍딸깍!' },
                { text: '반짝이는 곳을 쉬지 말고 빠르게 두 번 눌러 보세요.' }],
        learn: '폴더·아이콘은 <b>왼쪽 버튼 두 번 빠르게(더블클릭)</b>로 열어요.<br>한 번만 누르면 <b>고르기</b>만 돼요. 창은 오른쪽 위 <b>✕</b>로 닫아요.',
        thanks: '딸깍딸깍! 빨리 두 번이었구나.'
      },
      {
        id: 'train-4', drill: 'rightclick', mouse: true, skill: '오른쪽 클릭 메뉴', student: '민지', role: '모둠장', face: '👩‍🎓', faceBg: '#ECE6FA',
        call: '모둠 과제 모을 새 폴더를\n만들어야 하는데 어떻게 해요?', init: {}, time: 100,
        hints: [{ text: '아이콘이 없는 <b>빈 곳</b>에서 <b>오른쪽 버튼</b>을 눌러 메뉴를 열어요.' },
                { text: '반짝이는 곳을 따라가요: 빈 곳 오른쪽 클릭 → 새로 만들기 → 폴더 → 이름 쓰고 Enter.' }],
        learn: '빈 곳에서 <b>오른쪽 클릭</b> → <b>새로 만들기 → 폴더</b>.<br>새 폴더 이름이 파랗게 골라져 있을 때 바로 쓰고 <b>Enter</b>.',
        thanks: '모둠과제 폴더 생겼다! 고마워요.'
      },
      {
        id: 'train-5', drill: 'drag', mouse: true, skill: '끌어서 놓기', student: '지안', role: '같은 반 친구', face: '🧑', faceBg: '#FFF0C2',
        call: '바탕화면이 너무 지저분해요.\n필요 없는 파일 좀 치워 줘요!', init: {}, time: 90,
        hints: [{ text: '파일 위에서 <b>왼쪽 버튼을 꾹 누른 채</b> 휴지통까지 옮기고, 그 위에서 손을 떼요.' },
                { text: '반짝이는 파일을 꾹 누른 채로, 반짝이는 휴지통까지 끌어 보세요.' }],
        learn: '<b>끌어서 놓기</b>: 왼쪽 버튼을 <b>꾹 누른 채</b> 옮기고, 놓을 곳에서 손을 떼요.<br>휴지통에 버린 파일은 다시 꺼낼 수도 있어요.',
        thanks: '와, 바탕화면이 깔끔해졌어요!'
      },
      {
        id: 'train-6', drill: 'wheel', mouse: true, skill: '휠(스크롤)', student: '은우', role: '같은 반 친구', face: '🧒', faceBg: '#FFE3EC',
        call: '가정통신문 끝에 문제가 있대요.\n근데 아래가 안 보여요!', init: {}, time: 90,
        hints: [{ text: '마우스 가운데 <b>바퀴(휠)</b>를 손가락으로 굴리면 글이 위아래로 움직여요.' },
                { text: '반짝이는 곳 위에 화살표를 두고 휠을 굴려 보세요. 답이 기억 안 나면 위로 굴려요.' }],
        learn: '마우스 가운데 <b>휠</b>을 굴리면 화면이 <b>위아래로</b> 움직여요.<br>오른쪽 <b>스크롤바</b>를 끌어도 돼요.',
        thanks: '도시락과 물! 덕분에 알았어요.'
      },
      {
        id: 'train-7', drill: 'keys', skill: '키 찾기', student: '시우', role: '같은 반 친구', face: '🧑‍🎓', faceBg: '#DCEBFA',
        call: '키보드에서 Enter랑 Space가\n어디 있는지 모르겠어요…', init: {}, time: 120, maxWrong: 5,
        failMsg: '키를 다섯 번 놓쳤어요. 아래 키보드 그림에서 자리를 먼저 찾아보고 다시!',
        hints: [{ text: '떨어지는 키를 아래 키보드 그림에서 찾아보세요. 가장 긴 키가 <b>Space</b>, 오른쪽 큰 키가 <b>Enter</b>예요.' },
                { text: '키보드 그림에서 반짝이는 키를 진짜 키보드에서 찾아 눌러요.' }],
        learn: '<b>Space</b>는 띄어쓰기, <b>Enter</b>는 줄 바꾸기·확인, <b>Backspace</b>는 왼쪽 글자 지우기.<br>글자 키에는 <b>영어와 한글</b>이 함께 적혀 있어요.',
        thanks: '이제 Enter 찾는 데 1초!'
      },
      {
        id: 'train-8', drill: 'login', skill: '한/영·Shift', student: '예준', role: '같은 반 친구', face: '👦', faceBg: '#E6F5EE',
        call: '아이디를 쳤는데\n‘ㅗ뭄2026’ 이렇게 나와요 😵', init: {}, time: 120,
        hints: [{ text: '이상한 한글이 나오면 <b>[한/영]</b> 키를 한 번! 대문자 G 와 느낌표 ! 는 <b>Shift</b>를 누른 채로 눌러요.' },
                { text: '반짝이는 칸과 키를 보세요. 한/영으로 영어로 바꾸고, Shift 를 누른 채 g 와 1 을 눌러요.' }],
        learn: '한글이 써지면 <b>[한/영]</b> 키로 바꿔요. 대문자만 나오면 <b>Caps Lock</b>을 꺼요.<br>대문자·기호 하나만 쓸 땐 <b>Shift</b>를 누른 채로.',
        thanks: '로그인 됐어요! 한/영 키였구나.'
      }
    ],
    power: [
      {
        id: 'power-1', student: '민준', seat: 3, face: '🧑‍🎓', faceBg: '#BCD9F2',
        call: '컴퓨터가 고장났어요!\n화면이 아예 까매요 😭',
        init: { monOn: false }, time: 60,
        win: desktop,
        hints: [{ text: '본체와 모니터의 불빛을 하나씩 살펴보세요. 마우스를 올리면 보여요.' },
                { text: '본체 불빛은 켜졌는데 모니터 불빛이 없네요. 모니터 오른쪽 아래 전원 버튼을 눌러 보세요.', target: 'monPower' }],
        learn: '본체와 모니터는 <b>전원이 따로</b>예요.<br>화면이 까마면 먼저 <b>모니터 불빛</b>을 보세요.',
        thanks: '헐… 고장 아니었네요? 고마워요!'
      },
      {
        id: 'power-2', student: '지우', seat: 5, face: '👩‍🎓', faceBg: '#FFD9CF',
        call: '모니터는 켜졌는데\n“신호 없음”만 떠요.',
        init: { pcOn: false }, time: 60,
        win: desktop,
        hints: [{ text: '모니터는 켜져 있어요. 그럼 화면을 보내 줄 쪽은요?' },
                { text: '본체 불빛이 꺼져 있어요. 본체 앞의 동그란 전원 버튼을 짧게 딸깍 눌러 보세요.', target: 'pcPower' }],
        learn: '“신호 없음”은 모니터가 <b>본체에게서 화면을 못 받는다</b>는 뜻이에요.<br>본체가 꺼져 있는지 먼저 보세요.',
        thanks: '본체가 꺼져 있던 거였구나!'
      },
      {
        id: 'power-3', student: '하준', seat: 9, face: '🧑‍🎓', faceBg: '#BFE6D6',
        call: '아무것도 안 켜져요.\n버튼을 눌러도 조용해요…',
        init: { tap: false, pcOn: false }, time: 90,
        win: desktop,
        hints: [{ text: '본체도 모니터도 반응이 없다면, 둘 다에 전기를 주는 곳이 있어요.' },
                { text: '책상 아래 멀티탭 스위치가 꺼져 있어요. 켠 다음 본체 전원 버튼도 눌러야 해요.', target: 'tap' }],
        learn: '모두 조용하면 <b>멀티탭 스위치</b>부터!<br>전기가 돌아와도 본체는 <b>전원 버튼</b>을 눌러야 켜져요.',
        thanks: '발로 스위치를 건드렸나 봐요. 헤헤.'
      },
      {
        id: 'power-4', student: '서윤', seat: 12, face: '👩‍🎓', faceBg: '#F8E3A3',
        call: '잠깐 화장실 다녀왔더니\n화면이 꺼졌어요. 숙제 쓰던 중인데…',
        init: { sleep: true, unsaved: true }, time: 60,
        win: (st, d) => d.screen === 'desktop' && !st.lostWork,
        hints: [{ text: '불빛이 꺼진 게 아니라 깜빡이고 있어요. 컴퓨터가 잠깐 잠든 거예요.' },
                { text: '잠든 컴퓨터는 키보드를 누르거나 마우스를 딸깍하면 깨어나요. 전원 버튼을 길게 누르면 숙제가 날아가요!', target: 'keyboard' }],
        learn: '불빛이 <b>깜빡이면</b> 잠든 거예요(절전 모드).<br><b>키보드나 마우스</b>로 깨우면 하던 일이 그대로 있어요.',
        thanks: '휴, 숙제 그대로 있어요!',
        fail: (st) => st.lostWork ? '강제로 꺼서 숙제가 날아갔어요.' : null
      },
      {
        id: 'power-5', student: '도윤', seat: 1, face: '🧑‍🎓', faceBg: '#D8CEF2',
        call: '모니터 버튼을 아무리 눌러도\n안 켜져요! 진짜 고장이죠?',
        init: { cables: { monpower: null } }, time: 90, loose: ['monpower'], good: {},
        win: desktop,
        hints: [{ text: '버튼을 눌러도 반응이 없다면, 버튼이 문제일까요 전기가 문제일까요?' },
                { text: '뒤에서 보기를 눌러 보세요. 모니터 전원선 플러그가 멀티탭에서 빠져 있어요.', target: 'viewBack' }],
        learn: '버튼을 눌러도 조용하면 <b>전원선</b>이 빠졌는지 보세요.<br>모니터는 멀티탭에 따로 꽂혀 있어요.',
        thanks: '청소 아주머니가 뽑으셨나 봐요.'
      },
      {
        id: 'power-6', student: '예린', seat: 7, face: '👩‍🎓', faceBg: '#BCD9F2', doc: true,
        call: '수업 끝! 컴퓨터 끄고 가도 돼요?\n(아까 쓴 감상문은 저장 안 했어요)',
        init: { unsaved: true }, time: 90,
        win: (st) => !st.pcOn && st.properShutdown && !st.lostWork,
        doneWhen: (st) => !st.pcOn && st.shuttingDown <= 0,
        hints: [{ text: '컴퓨터는 버튼이나 멀티탭이 아니라 화면에서 끄는 거예요. 화면을 눌러 크게 보세요.' },
                { text: '화면 왼쪽 아래 [시작] → [전원] → [시스템 종료]. 저장하겠냐고 물으면 [저장]!', target: 'screen' }],
        learn: '컴퓨터는 <b>시작 → 전원 → 시스템 종료</b>로 꺼요.<br>끄기 전에 <b>저장</b>부터!',
        thanks: '감상문도 저장했어요. 내일 이어서 써야지.',
        fail: (st) => st.lostWork ? '저장하지 않은 감상문이 날아갔어요.' : (st.forced ? '강제로 꺼서 컴퓨터가 놀랐어요.' : null)
      },
      {
        id: 'power-7', student: '시윤', seat: 10, face: '🧑‍🎓', faceBg: '#FFE3EC',
        call: '본체 버튼을 아무리 눌러도 조용해요.\n멀티탭은 분명 켜져 있어요!',
        init: { psu: false, pcOn: false }, time: 90,
        win: desktop,
        hints: [{ text: '멀티탭은 켜져 있고 모니터도 켜져요. 그럼 전기가 본체 <b>안으로</b> 들어가는 곳은요? 본체 뒤를 살펴보세요.' },
                { text: '<b>뒤에서 보기</b> → 본체 전원선 옆 작은 스위치가 <b>O</b>(꺼짐)예요. <b>I</b> 쪽으로 켠 다음, 앞에서 본체 전원 버튼을 눌러요.', target: 'viewBack' }],
        learn: '본체 뒤 전원선 옆에 <b>파워 스위치</b>가 있어요. <b>I</b>는 켜짐, <b>O</b>는 꺼짐.<br>O 이면 앞 전원 버튼을 눌러도 조용해요. I 로 켜고 앞 버튼을 눌러요.',
        thanks: '뒤에도 스위치가 있었구나! 청소하다 눌렸나 봐요.'
      }
    ],
    connect: [
      {
        id: 'connect-1', student: '서연', seat: 7, face: '👩‍🎓', faceBg: '#F8E3A3',
        call: '모니터가 “신호 없음”이래요.\n어제 자리를 옮겼거든요.',
        init: { cables: { hdmi: null } }, loose: ['hdmi'], good: { mouse: 'mb-usb1', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 90,
        win: desktop,
        hints: [{ text: '모니터도 본체도 켜져 있어요. 둘을 잇는 선은 괜찮을까요? 뒤에서 보세요.' },
                { text: 'HDMI 선을 끌어다 본체 뒤 HDMI 구멍에 꽂으세요. 그래픽카드가 있으면 그래픽카드 쪽이에요.', target: 'viewBack' }],
        learn: '모니터와 본체는 <b>모니터 선(HDMI·DP)</b>으로 이어져요.<br>선이 빠지면 “신호 없음”이 떠요.',
        thanks: '선이 빠져 있었네요!'
      },
      {
        id: 'connect-2', explain: 'board', student: '태민', seat: 11, face: '🧑‍🎓', faceBg: '#BFE6D6',
        call: '선은 분명히 꽂았는데\n아직도 “신호 없음”이에요!',
        init: { cables: { hdmi: 'mb-hdmi' } }, good: { mouse: 'mb-usb1', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 90,
        win: desktop,
        hints: [{ text: 'HDMI 구멍이 본체 뒤에 두 개 있어요. 위쪽은 메인보드, 아래쪽 긴 판은 그래픽카드예요.' },
                { text: '그래픽카드가 있는 컴퓨터는 그래픽카드 쪽으로 화면이 나와요. 아래쪽 HDMI로 옮겨 꽂으세요.', target: 'viewBack' }],
        learn: '<b>그래픽카드</b>는 화면 그림만 그리는 부품이에요. 그래픽카드가 있으면 그림이 <b>그래픽카드로만</b> 나와서,<br>아래쪽 그래픽카드 단자에 꽂아야 해요. 없으면 메인보드 단자에 꽂아요.',
        thanks: '구멍이 두 개라 헷갈렸어요.'
      },
      {
        id: 'connect-3', explain: 'board', student: '수아', seat: 2, face: '👩‍🎓', faceBg: '#FFD9CF',
        call: '이 컴퓨터는 좀 달라 보여요.\n모니터 선 어디에 꽂아요?',
        init: { gpu: false, cables: { hdmi: null } }, loose: ['hdmi'], good: { mouse: 'mb-usb1', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 90,
        win: desktop,
        hints: [{ text: '이 본체 뒤에는 그래픽카드 판이 없어요. 그럼 화면은 어디서 나올까요?' },
                { text: '그래픽카드가 없으면 메인보드 쪽 HDMI 구멍에 꽂아요.', target: 'viewBack' }],
        learn: '<b>그래픽카드가 없는</b> 컴퓨터는 메인보드 단자로 화면이 나와요.<br>본체마다 뒤를 꼭 살펴보세요.',
        thanks: '컴퓨터마다 다르구나!'
      },
      {
        id: 'connect-4', student: '준호', seat: 8, face: '🧑‍🎓', faceBg: '#D8CEF2',
        call: '마우스도 안 움직이고\n키보드도 안 쳐져요!',
        init: { cables: { mouse: null, keyboard: null } }, loose: ['mouse', 'keyboard'], good: { hdmi: 'gpu-hdmi', pcpower: 'pc-power', monpower: 'tap2' }, time: 90,
        win: (st, d) => d.screen === 'desktop' && d.mouseOk && d.keyboardOk,
        hints: [{ text: '화면은 잘 나와요. 그럼 마우스와 키보드에서 본체로 가는 선은요?' },
                { text: '뒤에서 보기 → 마우스 선과 키보드 선(USB)을 USB 구멍 아무 데나 꽂으세요.', target: 'viewBack' }],
        learn: '마우스·키보드는 <b>USB</b>로 본체에 이어져요.<br>USB 구멍은 어느 것이든 괜찮아요.',
        thanks: '움직인다! 고마워요.'
      },
      {
        id: 'connect-5', student: '하은', seat: 4, face: '👩‍🎓', faceBg: '#BCD9F2',
        call: '영상은 나오는데\n이어폰에서 소리가 하나도 안 나요.',
        init: { cables: { headset: 'jack-pink' } }, good: { hdmi: 'gpu-hdmi', mouse: 'mb-usb1', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 90,
        win: (st, d) => d.screen === 'desktop' && d.sound === 'ok',
        hints: [{ text: '이어폰 선이 어디에 꽂혀 있는지 뒤에서 보세요. 구멍 색깔이 달라요.' },
                { text: '분홍 구멍은 마이크(소리 넣기), 초록 구멍이 이어폰(소리 듣기)이에요. 초록으로 옮겨요.', target: 'viewBack' }],
        learn: '<b>초록</b> = 이어폰·스피커(소리 나옴)<br><b>분홍</b> = 마이크(소리 들어감)',
        thanks: '들린다! 색깔에 뜻이 있었네요.'
      },
      {
        id: 'connect-6', student: '민서', seat: 10, face: '👩‍🎓', faceBg: '#BFE6D6',
        call: '선도 다 맞게 꽂혀 있는데\n“신호 없음”… 이번엔 진짜 고장?',
        init: { monInput: 'dp' }, good: { hdmi: 'gpu-hdmi', mouse: 'mb-usb1', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 90,
        win: desktop,
        hints: [{ text: '모니터는 어떤 구멍으로 화면을 받을지 스스로 골라요. 지금 무엇을 고르고 있을까요?' },
                { text: '모니터 아래 작은 [입력] 버튼을 눌러 HDMI로 바꿔 보세요.', target: 'monInput' }],
        learn: '모니터의 <b>입력 신호</b>가 꽂은 선(HDMI·DP)과 같아야 해요.<br>모니터의 <b>입력</b> 버튼으로 바꿔요.',
        thanks: '누가 버튼을 눌러 놨나 봐요!'
      },
      {
        id: 'connect-7', student: '지호', seat: 6, face: '🧑‍🎓', faceBg: '#FFD9CF',
        call: '청소하다 선이 전부 빠졌어요…\n다 꽂고 켜 주세요!',
        init: { pcOn: false, cables: { hdmi: null, pcpower: null, monpower: null, mouse: null, keyboard: null } },
        loose: ['pcpower', 'monpower', 'hdmi', 'mouse', 'keyboard'], good: {}, time: 150,
        win: (st, d) => d.screen === 'desktop' && d.mouseOk && d.keyboardOk,
        hints: [{ text: '뒤에서 선 다섯 개를 하나씩 꽂아요. 모양이 맞는 구멍에만 들어가요.' },
                { text: '본체 전원선 → 본체, 모니터 전원선 → 멀티탭, HDMI → 그래픽카드, USB 두 개 → USB. 그다음 앞에서 본체 전원 버튼!', target: 'viewBack' }],
        learn: '<b>전원선 → 모니터 선 → USB</b> 순서로 꽂고<br>마지막에 <b>본체 전원 버튼</b>을 눌러요.',
        thanks: '와, 처음 산 날처럼 됐어요!'
      }
    ],
    // 창·파일실: 크게 본 학생 화면 안에서 마우스로 고친다 (js/desk.js). desk: 화면 속 '출동'
    window: [
      {
        id: 'window-1', drill: 'winMin', desk: true, skill: '최소화', student: '가온', seat: 3, face: '🧑‍🎓', faceBg: '#ECE6FA',
        call: '감상문 쓰던 창이 꺼졌어요!\n다 날아갔나 봐요 😭', time: 80,
        hints: [{ text: '창은 꺼진 게 아닐 수도 있어요. 화면 <b>맨 아래 줄</b>(작업 표시줄)을 살펴봐요.' },
                { text: '작업 표시줄의 <b>📝 메모장</b> 단추를 눌러요.' }],
        learn: '<b>—(최소화)</b>는 창을 끄는 게 아니라 아래 <b>작업 표시줄</b>로 내려 두는 거예요.<br>작업 표시줄 단추를 누르면 돌아와요. 끄는 건 <b>✕</b>.',
        thanks: '다행이다! 꺼진 줄 알았어요.'
      },
      {
        id: 'window-2', drill: 'winBehind', desk: true, skill: '겹친 창', student: '나래', seat: 8, face: '👩‍🎓', faceBg: '#DCEBFA',
        call: '검색하던 창이 갑자기 없어졌어요!\n다시 검색해야 해요?', time: 80,
        hints: [{ text: '창은 종이처럼 <b>겹쳐요</b>. 큰 창 뒤에 숨어 있을지도 몰라요.' },
                { text: '작업 표시줄의 <b>🧭 브라우저</b> 단추를 누르면 맨 앞으로 와요.' }],
        learn: '창은 <b>겹쳐요</b>. 뒤에 숨은 창은 작업 표시줄 단추를 누르면 <b>맨 앞</b>으로 와요.',
        thanks: '뒤에 숨어 있었구나!'
      },
      {
        id: 'window-3', drill: 'winMax', desk: true, skill: '최대화', student: '다온', seat: 12, face: '🧑‍🎓', faceBg: '#FFE3EC',
        call: '창이 너무 작아서\n글씨가 다 안 보여요!', time: 80,
        hints: [{ text: '창 오른쪽 위 단추 세 개(— ▢ ✕) 중에 창을 <b>크게</b> 하는 단추가 있어요.' },
                { text: '<b>▢(최대화)</b>를 눌러요. 제목 표시줄을 두 번 눌러도 돼요.' }],
        learn: '<b>▢(최대화)</b>를 누르면 창이 화면 가득 커져요. <b>❐</b>를 누르면 원래 크기로.<br>제목 표시줄을 두 번 눌러도 같아요.',
        thanks: '와, 글씨가 다 보여요!'
      },
      {
        id: 'window-4', drill: 'winDrag', desk: true, skill: '창 옮기기', student: '라온', seat: 5, face: '👧', faceBg: '#BFE6D6',
        call: '창이 화면 밖으로 나가서\n✕ 단추가 안 보여요!', time: 90,
        hints: [{ text: '창은 맨 위 <b>제목 표시줄</b>을 잡고 끌면 옮길 수 있어요.' },
                { text: '제목 표시줄을 누른 채 <b>왼쪽으로 끌어</b> 오세요. 그다음 ✕.' }],
        learn: '창은 맨 위 <b>제목 표시줄</b>을 잡고 <b>끌면</b> 옮겨져요.',
        thanks: '창도 끌어서 옮길 수 있구나!'
      },
      {
        id: 'window-5', drill: 'winDown', desk: true, skill: '다운로드 폴더', student: '마루', seat: 9, face: '🧑', faceBg: '#FFF0C2',
        call: '선생님이 올린 학습지를 받았는데\n어디로 갔는지 모르겠어요!', time: 100,
        hints: [{ text: '파일을 보려면 작업 표시줄의 <b>📁 파일 탐색기</b>를 열어요. 받은 파일은 어느 폴더로 갈까요?' },
                { text: '파일 탐색기 → <b>⬇️ 다운로드</b> → 과학 학습지를 두 번 딸깍!' }],
        learn: '인터넷에서 받은 파일은 보통 <b>다운로드</b> 폴더로 가요.<br>파일 탐색기 → 다운로드!',
        thanks: '다운로드 폴더에 있었네요!'
      },
      {
        id: 'window-6', drill: 'winSave', desk: true, skill: '저장 위치', student: '보라', seat: 1, face: '👩‍🎓', faceBg: '#FFD9CF',
        call: '지난번에 저장했는데 문서 폴더에 없었어요.\n이번엔 꼭 문서 폴더에 저장하고 싶어요!', time: 100,
        hints: [{ text: '메모장의 <b>파일</b> 메뉴에 저장이 있어요. 저장 창에서 <b>저장 위치</b>를 꼭 봐요.' },
                { text: '파일 → 다른 이름으로 저장 → 왼쪽에서 <b>📄 문서</b> → 저장!' }],
        learn: '저장할 때는 저장 창에서 <b>어느 폴더</b>에 <b>무슨 이름</b>으로 저장되는지 꼭 확인해요.',
        thanks: '저장 위치를 보는 거였구나!'
      },
      {
        id: 'window-7', drill: 'winTrash', desk: true, skill: '휴지통 복원', student: '새롬', seat: 10, face: '🧒', faceBg: '#E6F5EE',
        call: '수학 숙제 파일을 실수로 지웠어요…\n영영 없어진 거죠?', time: 100,
        hints: [{ text: '지운 파일은 바로 없어지지 않고 <b>휴지통</b>으로 가요. 바탕화면의 휴지통을 두 번 딸깍!' },
                { text: '수학 숙제를 <b>오른쪽 클릭</b> → <b>복원</b>. ‘휴지통 비우기’는 절대 안 돼요!' }],
        learn: '지운 파일은 <b>휴지통</b>에 남아요. 오른쪽 클릭 → <b>복원</b>하면 원래 자리로 돌아와요.<br>휴지통을 <b>비우면</b> 되살릴 수 없어요!',
        thanks: '휴지통에 있었구나! 살았다!'
      },
      {
        id: 'window-8', drill: 'winSnap', desk: true, skill: '창 분할', student: '아린', seat: 6, face: '👧', faceBg: '#DCEBFA',
        call: '자료를 보면서 보고서를 쓰는데\n창을 왔다 갔다 하느라 정신없어요!', time: 100,
        hints: [{ text: '창을 <b>반쪽씩 나란히</b> 놓을 수 있어요. 제목 표시줄을 잡고 화면 <b>왼쪽 끝</b>까지 끌어 봐요.' },
                { text: '마우스가 화면 끝에 <b>닿아서</b> 반투명한 자리가 보일 때 손을 떼요. 다른 창은 <b>오른쪽 끝</b>으로!' }],
        learn: '창 제목 표시줄을 잡고 화면 <b>왼쪽·오른쪽 끝</b>까지 끌면 창이 <b>반쪽</b>에 딱 붙어요(창 분할).<br><b>위쪽 끝</b>은 최대화. 붙은 창을 끌어 내리면 원래 크기로 돌아와요.',
        thanks: '나란히 보니까 훨씬 편해요!'
      }
    ],

    // 단축키 도장: 화면 속 작은 운영체제 + 아래 화면 키보드 (js/desk.js). Alt·Win 조합은 화면 키보드로
    keys: [
      {
        id: 'keys-1', drill: 'kbCopy', desk: true, skill: 'Ctrl+C · Ctrl+V', student: '하람', seat: 4, face: '🧑‍🎓', faceBg: '#FFE3EC',
        call: '책 문장을 감상문에 그대로 옮겨야 하는데\n한 글자씩 치다가 자꾸 틀려요!', time: 110,
        hints: [{ text: '옮길 글자를 <b>끌어서 파랗게</b> 고르고(문장 위를 빠르게 <b>세 번 딸깍</b>해도 돼요) <b>Ctrl + C</b>(복사), 붙일 곳에서 <b>Ctrl + V</b>(붙여넣기)!' },
                { text: '화면 키보드에서 <b>Ctrl</b>을 누르면 노랗게 켜져요. 그다음 <b>C</b>. 진짜 키보드는 Ctrl을 누른 채 C.' }],
        learn: '<b>Ctrl + C</b> 복사, <b>Ctrl + V</b> 붙여넣기.<br>먼저 <b>고르고</b>(끌기 · 두 번 딸깍 = 낱말 · 세 번 딸깍 = 한 줄) → 복사 → 붙일 곳을 누르고 → 붙여넣기!',
        thanks: '한 글자도 안 틀렸어요! 이제 손 안 아프겠다.'
      },
      {
        id: 'keys-2', drill: 'kbUndo', desk: true, skill: 'Ctrl+Z', student: '윤슬', seat: 7, face: '👧', faceBg: '#DCEBFA',
        call: '보고서를 쓰다가 뭘 잘못 눌렀더니\n글이 다 사라지고 ㅋㅋㅋ만 남았어요!', time: 90,
        hints: [{ text: '방금 한 일을 거꾸로 돌리는 단축키가 있어요. <b>Ctrl + Z</b>!' },
                { text: 'Ctrl + Z 는 <b>한 번에 한 걸음</b>씩 돌아가요. 덜 돌아오면 한 번 더!' }],
        learn: '<b>Ctrl + Z</b> 되돌리기 — 방금 한 일을 취소해요.<br>여러 번 누르면 더 앞으로 돌아가요.',
        thanks: '살았다! 처음부터 다시 쓰는 줄 알았어요.'
      },
      {
        id: 'keys-3', drill: 'kbSave', desk: true, skill: 'Ctrl+S', student: '도윤', seat: 2, face: '🧑', faceBg: '#FFF0C2',
        call: '수업 끝나기 전에 저장하래요!\n저장 메뉴가 어디 있는지 못 찾겠어요.', time: 70,
        hints: [{ text: '메뉴를 안 찾아도 돼요. 저장 단축키는 <b>Ctrl + S</b> (Save)!' },
                { text: '제목 앞에 <b>*</b> 가 있으면 아직 저장 안 된 거예요. Ctrl + S 하면 사라져요.' }],
        learn: '<b>Ctrl + S</b> 저장. 쓰는 중간중간 자주 눌러요!<br>처음 저장할 때는 저장 창이 떠요(위치와 이름 확인).',
        thanks: '이제 수시로 Ctrl + S 할래요!'
      },
      {
        id: 'keys-4', drill: 'kbMove', desk: true, skill: 'Ctrl+A · X · V', student: '시우', seat: 11, face: '🧒', faceBg: '#E6F5EE',
        call: '체험학습 사진을 전부 USB로 옮겨야 해요.\n하나씩 끌다가 팔 빠지겠어요!', time: 120,
        hints: [{ text: '<b>Ctrl + A</b> 는 모두 고르기(빈 곳부터 끌어서 덮어도 돼요), <b>Ctrl + X</b> 는 잘라 내기(옮기기), <b>Ctrl + V</b> 는 붙여넣기예요.' },
                { text: '사진 폴더에서 Ctrl + A → Ctrl + X → 왼쪽 <b>💾 USB</b> 열기 → Ctrl + V.' }],
        learn: '<b>Ctrl + A</b> 모두 고르기 · <b>Ctrl + X</b> 잘라 내기 · <b>Ctrl + V</b> 붙여넣기.<br>복사(C)는 원래 자리에 남고, 잘라 내기(X)는 옮겨져요.',
        thanks: '한 번에 다 옮겨졌다! 신기해요.'
      },
      {
        id: 'keys-5', drill: 'kbDesk', desk: true, skill: 'Win+D', student: '예린', seat: 6, face: '👩‍🎓', faceBg: '#ECE6FA',
        call: '창이 너무 많이 열려서\n바탕화면 파일이 안 보여요!', time: 90,
        hints: [{ text: '모든 창을 한꺼번에 내려 바탕화면을 보는 단축키가 있어요. <b>Win(⊞) + D</b> (Desktop)!' },
                { text: '화면 키보드 왼쪽 아래 <b>⊞ Win</b> 을 켜고 <b>D</b>. 그다음 수행평가를 두 번 딸깍!' }],
        learn: '<b>Win(⊞) + D</b> 바탕화면 보기. 한 번 더 누르면 창이 돌아와요.',
        thanks: '창을 하나씩 안 닫아도 되네요!'
      },
      {
        id: 'keys-6', drill: 'kbSwitch', desk: true, skill: 'Alt+Tab', student: '준서', seat: 9, face: '🧑‍🎓', faceBg: '#BFE6D6',
        call: '영상을 전체 화면으로 봤더니 아래 줄이 안 보여요.\n숙제 창으로 어떻게 가요?', time: 100,
        hints: [{ text: '열린 창 사이를 오가는 단축키: <b>Alt</b> 를 누른 채 <b>Tab</b>!' },
                { text: '화면 키보드에서 Alt 를 켜고 Tab 을 눌러 <b>메모장</b>까지 고른 뒤, <b>Alt 를 다시 눌러 놓아요</b>.' }],
        learn: '<b>Alt + Tab</b> 창 바꾸기. Alt 를 누른 채 Tab 을 누를 때마다 다음 창, Alt 를 놓으면 그 창으로!',
        thanks: '작업 표시줄이 없어도 갈 수 있네요!'
      },
      {
        id: 'keys-7', drill: 'kbSnip', desk: true, skill: 'Win+Shift+S', student: '하윤', seat: 12, face: '👧', faceBg: '#FFD9CF',
        call: '이상한 오류 창이 떴어요.\n선생님이 화면을 찍어서 게시판에 올려 달래요!', time: 140,
        hints: [{ text: '화면 일부를 찍는 단축키: <b>Win + Shift + S</b>. 찍은 사진은 <b>Ctrl + V</b> 로 붙여요.' },
                { text: 'Win, Shift 를 켜고 S → 오류 창보다 조금 넓게 <b>끌어서</b> 찍기 → 글쓰기 칸 누르고 Ctrl + V → 올리기.' }],
        learn: '<b>Win + Shift + S</b> 화면 캡처 → 끌어서 찍을 곳 고르기 → <b>Ctrl + V</b> 로 붙여넣기.<br>휴대폰으로 화면을 찍지 않아도 돼요!',
        thanks: '선생님이 바로 보셨대요. 고마워요!'
      },
      {
        id: 'keys-8', drill: 'kbSnap', desk: true, skill: 'Win+←·→', student: '윤서', seat: 3, face: '🧑‍🎓', faceBg: '#E6F5EE',
        call: '자료랑 발표 대본을 나란히 보고 싶은데\n끌어서 붙이는 게 자꾸 미끄러져요!', time: 120,
        hints: [{ text: '창을 반쪽에 붙이는 단축키: <b>Win + ←</b> (왼쪽), <b>Win + →</b> (오른쪽).' },
                { text: '메모장에서 Win + → → 브라우저를 눌러 앞으로 → Win + ←. 화면 키보드 오른쪽 아래에 방향키가 있어요.' }],
        learn: '<b>Win + ←</b> 왼쪽 반쪽, <b>Win + →</b> 오른쪽 반쪽.<br><b>Win + ↑</b> 최대화, <b>Win + ↓</b> 원래 크기(한 번 더 누르면 내리기).',
        thanks: '키 두 번이면 끝이네요!'
      }
    ],
    // 인터넷 상황실: init.net 이 있으면 인터넷 층이 켜진다 (sim.js N1~N8).
    // 고친 뒤에는 quiz(말 바로잡기)로 끝난다. tellOk: 선생님께 알리는 것이 정답인 출동.
    net: [
      {
        id: 'net-1', skill: '랜선 ≠ 와이파이', student: '하린', seat: 4, face: '👩‍🎓', faceBg: '#E6F5EE',
        call: '와이파이가 고장났어요!\n인터넷이 하나도 안 돼요.',
        init: { net: {}, cables: { lan: null } }, loose: ['lan'], good: { hdmi: 'gpu-hdmi', mouse: 'mb-usb1', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 100,
        win: (st, d) => d.net === 'ok' && st.net.shown === 'ok',
        hints: [{ text: '화면 오른쪽 아래 <b>연결 아이콘</b>과 <b>공유기 불빛</b>을 살펴보세요. 이 컴퓨터는 무엇으로 인터넷에 이어져 있을까요?' },
                { text: '아이콘이 “랜선 연결 안 됨”이에요. <b>뒤에서 보기</b>에서 노란 랜선을 본체의 랜선 구멍에 꽂으세요.', target: 'viewBack' }],
        quiz: { q: '하린이는 <b>“와이파이가 고장”</b>이라고 했어요.<br>진짜로 끊겼던 곳은?',
                opts: [{ t: '📶 와이파이', no: '이 컴퓨터는 와이파이를 안 써요. 선으로 이어져 있어요!' }, { t: '🔗 랜선', ok: true },
                       { t: '📡 공유기', no: '공유기 불빛은 평소대로였어요.' }, { t: '🌐 인터넷 전체', no: '옆 친구는 인터넷이 잘 됐어요.' }] },
        learn: '컴퓨터실 컴퓨터는 대부분 <b>랜선</b>으로 인터넷에 이어져요.<br><b>와이파이</b>는 선 없이 공유기와 잇는 방법일 뿐, 인터넷 그 자체가 아니에요.',
        thanks: '와이파이가 아니라 랜선이었구나!'
      },
      {
        id: 'net-2', skill: '브라우저 다시 열기', student: '유나', seat: 9, face: '👧', faceBg: '#FFE3EC',
        call: '인터넷을 실수로 꺼 버렸어요!\n✕ 눌렀더니 다 사라졌어요 😢',
        init: { net: { browser: false } }, time: 90,
        win: (st) => st.net.browser && st.net.shown === 'ok',
        hints: [{ text: '화면을 눌러 크게 보세요. 인터넷이 꺼진 걸까요, 인터넷을 <b>보여 주던 프로그램</b>이 닫힌 걸까요?' },
                { text: '화면 아래 작업 표시줄의 🌐 <b>브라우저</b>를 누르거나, 바탕화면 브라우저 아이콘을 빠르게 두 번 눌러요.', target: 'browser' }],
        quiz: { q: '유나는 <b>“인터넷을 꺼 버렸다”</b>고 했어요.<br>진짜로 꺼졌던 것은?',
                opts: [{ t: '🌐 인터넷', no: '연결 아이콘은 계속 “인터넷 됨”이었어요.' }, { t: '🧭 브라우저(프로그램)', ok: true },
                       { t: '📡 공유기', no: '공유기는 아무도 안 건드렸어요.' }, { t: '💻 컴퓨터', no: '컴퓨터는 계속 켜져 있었어요.' }] },
        learn: '<b>브라우저</b>는 인터넷 사이트를 보여 주는 <b>프로그램</b>이에요.<br>✕로 닫아도 인터넷은 그대로! 작업 표시줄에서 다시 열면 돼요.',
        thanks: '인터넷을 끈 게 아니라 창을 닫은 거였네요!'
      },
      {
        id: 'net-3', skill: 'F5 새로고침', student: '도현', seat: 2, face: '🧑‍🎓', faceBg: '#DCEBFA',
        call: '선생님이 방금 과제 올렸대요.\n인터넷 고장인지 저만 안 보여요!',
        init: { net: { stale: true, newPost: '[과제] 과학 탐구 보고서 — 금요일까지' } }, time: 90,
        win: (st) => !st.net.stale && st.net.shown === 'ok',
        hints: [{ text: '연결 아이콘은 괜찮은지 보고, 화면을 크게 열어 보세요. 이 화면은 <b>언제</b> 열어 둔 걸까요?' },
                { text: '열어 둔 화면은 저절로 바뀌지 않아요. 키보드 <b>F5</b>를 누르거나 주소창 옆 <b>↻</b>를 눌러요.', target: 'reload' }],
        quiz: { q: '도현이는 <b>“인터넷 고장”</b>이라고 했어요.<br>진짜 이유는?',
                opts: [{ t: '🌐 인터넷이 끊김', no: '인터넷은 처음부터 잘 됐어요. 연결 아이콘을 보세요!' }, { t: '🔄 옛날 화면 그대로였음', ok: true },
                       { t: '📶 와이파이 고장', no: '이 컴퓨터는 랜선이고, 연결도 잘 돼 있었어요.' }, { t: '🏫 사이트 고장', no: '사이트는 잘 열렸어요. 새 글을 아직 안 받아 왔을 뿐!' }] },
        learn: '열어 둔 화면은 <b>저절로 바뀌지 않아요</b>.<br><b>F5</b>(또는 ↻)로 <b>새로고침</b>하면 새 내용을 다시 받아 와요.',
        thanks: '과제 떴어요! F5 하나로 되네요.'
      },
      {
        id: 'net-4', skill: '한 사이트만 안 될 때', student: '지호', seat: 11, face: '🧑', faceBg: '#FFF0C2',
        call: '인터넷이 고장났어요!\n학교 누리집이 안 열려요.',
        init: { net: { down: { school: true } } }, time: 100,
        win: (st) => st.net.otherOk,
        hints: [{ text: '연결 아이콘·공유기·옆 친구를 살펴보세요. 그리고 <b>다른 사이트</b>는 열리는지 확인해 봐요.' },
                { text: '화면을 크게 열고, 바로가기 줄의 🔎 <b>찾아봐 검색</b>을 눌러 보세요. 열리면 내 인터넷은 멀쩡해요!', target: 'search' }],
        quiz: { q: '지호는 <b>“인터넷이 고장”</b>이라고 했어요.<br>진짜로 문제였던 곳은?',
                opts: [{ t: '🌐 인터넷', no: '다른 사이트는 잘 열렸어요. 인터넷은 멀쩡해요!' }, { t: '📡 공유기', no: '공유기 불빛도 평소대로였어요.' },
                       { t: '🏫 학교 누리집(그 사이트)', ok: true }, { t: '💻 지호 컴퓨터', no: '같은 컴퓨터로 다른 사이트는 열렸어요.' }] },
        learn: '<b>한 사이트만</b> 안 열리면 그 사이트 문제예요. <b>다른 사이트</b>가 열리는지 먼저 봐요.<br>공유기나 컴퓨터를 끄지 말고, 잠시 뒤에 다시!',
        thanks: '누리집이 점검 중이었구나. 이따 다시 볼게요!'
      },
      {
        id: 'net-5', skill: '비행기 모드', student: '수빈', seat: 6, face: '👩‍🎓', faceBg: '#ECE6FA',
        call: '이 컴퓨터는 와이파이를 쓰는데\n와이파이가 아예 안 잡혀요!',
        init: { net: { link: 'wifi', airplane: true } }, time: 90,
        win: (st, d) => d.net === 'ok' && st.net.shown === 'ok',
        hints: [{ text: '화면 오른쪽 아래 <b>연결 아이콘</b> 모양을 살펴보세요. 와이파이 부채꼴 대신 무엇이 보이나요?' },
                { text: '아이콘이 ✈️ 비행기예요! 화면을 크게 열고 연결 아이콘을 눌러 <b>비행기 모드</b>를 끄거나 <b>와이파이</b>를 다시 켜요.', target: 'neticon' }],
        quiz: { q: '수빈이는 <b>“와이파이가 안 잡힌다”</b>고 했어요.<br>와이파이를 막고 있던 것은?',
                opts: [{ t: '📡 공유기', no: '공유기는 잘 켜져 있었어요. 옆 친구는 인터넷이 잘 됐잖아요!' }, { t: '✈️ 비행기 모드', ok: true },
                       { t: '🔗 랜선', no: '이 컴퓨터는 랜선이 아니라 와이파이로 이어져요.' }, { t: '🌐 인터넷 전체', no: '다른 기기는 인터넷이 잘 됐어요.' }] },
        learn: '<b>비행기 모드</b>를 켜면 와이파이가 꺼져요.<br>연결 아이콘이 <b>✈️</b>면 눌러서 비행기 모드를 끄거나 와이파이를 다시 켜요.',
        thanks: '비행기 모드가 왜 켜져 있었지? 고마워요!'
      },
      {
        id: 'net-6', skill: '공유기 다시 켜기', student: '준서', role: '우리 집 동생 · 집 공유기', face: '🧒', faceBg: '#FFE3B8',
        call: '와이파이는 연결됐다는데\n인터넷이 하나도 안 돼!',
        init: { net: { link: 'wifi', routerHung: true, routerOk: true } }, time: 120,
        win: (st, d) => d.net === 'ok' && st.net.shown === 'ok',
        hints: [{ text: '와이파이는 <b>기기 ↔ 공유기</b>, 인터넷은 <b>공유기 ↔ 바깥세상</b>이에요. 공유기 불빛을 살펴보세요.' },
                { text: '인터넷 불빛만 평소와 달라요. 공유기 <b>전원 버튼</b>을 눌러 끄고, 잠깐 기다렸다 다시 켜요.', target: 'router' }],
        quiz: { q: '준서는 <b>“와이파이는 됐는데 인터넷이 안 된다”</b>고 했어요.<br>멈춰 있던 곳은?',
                opts: [{ t: '📶 와이파이', no: '와이파이는 처음부터 “연결됨”이었어요.' }, { t: '💻 컴퓨터', no: '옆 사람 기기도 안 됐어요. 컴퓨터 하나의 문제가 아니에요.' },
                       { t: '📡 공유기', ok: true }, { t: '🧭 브라우저', no: '브라우저는 잘 열렸어요. 받아 올 길이 막혔던 거예요.' }] },
        learn: '와이파이 <b>연결됨</b> ≠ 인터넷 <b>됨</b>! 집 공유기가 멈추면 <b>끄고 → 잠깐 기다렸다 → 켜기</b>.<br>RESET 구멍은 설정이 지워지니 누르지 않아요. 학교 공유기는 선생님께!',
        thanks: '된다! 공유기도 가끔 쉬어야 하는구나.'
      },
      {
        id: 'net-7', skill: '모두 안 될 때', student: '서진', seat: 5, face: '🧑‍🎓', faceBg: '#FFD9CF',
        call: '인터넷이 안 돼요!\n공유기 껐다 켜 볼까요?',
        init: { net: { outside: false } }, tellOk: true, time: 100,
        win: (st) => st.net.told,
        hints: [{ text: '나만 안 되는지, <b>모두</b> 안 되는지부터 봐요. 옆 친구 기기와 공유기 불빛을 살펴보세요.' },
                { text: '옆 친구도 안 되고 공유기 인터넷 불빛도 꺼져 있어요. 학교 밖 인터넷 문제예요. <b>🙋 선생님께 알리기</b>!', target: 'tell' }],
        quiz: { q: '서진이는 <b>“공유기를 껐다 켜 볼까?”</b> 했어요.<br>진짜로 끊긴 곳은?',
                opts: [{ t: '🔗 랜선', no: '랜선은 잘 꽂혀 있었어요.' }, { t: '💻 서진이 컴퓨터', no: '옆 친구들도 다 안 됐어요.' },
                       { t: '🌐 학교 밖 인터넷(통신사)', ok: true }, { t: '🧭 브라우저', no: '브라우저는 잘 열렸어요.' }] },
        learn: '<b>모두</b> 안 되면 내 컴퓨터 문제가 아니에요. 학교 밖 인터넷(통신사) 쪽일 수 있어요.<br>학교 기계는 만지지 말고 <b>선생님께 알리기</b>!',
        thanks: '우리 반 전체가 안 됐구나. 선생님이 연락하신대요!'
      }
    ],

    // 복붙 연습실: 단축키 도장에서 배운 복사·붙여넣기를 손에 익히는 과제. 할 때마다 글이 바뀐다 (js/desk.js 의 clip…)
    clip: [
      {
        id: 'clip-1', drill: 'clipWord', desk: true, practice: true, role: '복붙 연습 과제', skill: '두 번 딸깍 = 낱말', student: '서진', seat: 5, face: '🧑‍🎓', faceBg: '#FFF3D6',
        call: '안내문에서 준비물만 뽑아 적는데\n끌어서 고르면 자꾸 쉼표까지 같이 잡혀요!', time: 120,
        hints: [{ text: '낱말 위를 <b>빠르게 두 번</b> 딸깍하면 그 낱말만 파랗게 골라져요(쉼표는 빼고!). 그다음 <b>Ctrl + C</b>.' },
                { text: '빈칸 <b>____</b> 도 두 번 딸깍하면 골라져요. 고른 채로 <b>Ctrl + V</b> 하면 빈칸이 낱말로 바뀌어요.' }],
        learn: '<b>두 번 딸깍</b> = 낱말 하나 고르기. 띄어쓰기·쉼표에서 끊겨요.<br>빈칸을 두 번 딸깍해 고른 채 붙여 넣으면 빈칸이 바뀌어요.',
        thanks: '쉼표 없이 깔끔하게 옮겨졌어요!'
      },
      {
        id: 'clip-2', drill: 'clipOnce', desk: true, practice: true, role: '복붙 연습 과제', skill: '한 번 복사 · 여러 번 붙이기', student: '가온', seat: 10, face: '👧', faceBg: '#E6F5EE',
        call: '모둠 이름을 네 군데에 써야 해요.\n쓸 때마다 다시 복사하러 가야 하나요?', time: 100,
        hints: [{ text: '복사한 글은 다른 걸 복사하기 전까지 계속 남아 있어요. <b>한 번 복사</b>하고 <b>Ctrl + V</b> 를 여러 번!' },
                { text: '모둠 이름을 두 번 딸깍 → Ctrl + C. 그다음 빈칸마다 두 번 딸깍 → Ctrl + V.' }],
        learn: '복사한 글은 <b>클립보드</b>에 남아요. 다른 걸 복사하기 전까지 <b>몇 번이든</b> 붙여 넣을 수 있어요.',
        thanks: '한 번만 복사했는데 네 군데 다 들어갔어요!'
      },
      {
        id: 'clip-3', drill: 'clipLine', desk: true, practice: true, role: '복붙 연습 과제', skill: '세 번 딸깍 = 한 줄', student: '다인', seat: 1, face: '👩‍🎓', faceBg: '#DCEBFA',
        call: '수칙 문장 세 개를 옮겨야 하는데\n긴 문장을 끝까지 끌기가 너무 어려워요!', time: 130,
        hints: [{ text: '문장 위를 <b>빠르게 세 번</b> 딸깍하면 그 줄이 통째로 골라져요. 끌지 않아도 돼요!' },
                { text: '옮길 문장을 세 번 딸깍 → Ctrl + C → 메모장 빈칸 두 번 딸깍 → Ctrl + V.' }],
        learn: '<b>세 번 딸깍</b> = 한 줄(문장) 통째로 고르기.<br>두 번은 낱말, 세 번은 줄!',
        thanks: '긴 문장도 딸깍딸깍딸깍이면 끝이네요!'
      },
      {
        id: 'clip-4', drill: 'clipCut', desk: true, practice: true, role: '복붙 연습 과제', skill: 'Ctrl+X 로 순서 바꾸기', student: '태오', seat: 6, face: '🧒', faceBg: '#FFE3EC',
        call: '순서를 뒤죽박죽 적었어요.\n지우고 다시 치기 싫은데 방법 없어요?', time: 160,
        hints: [{ text: '줄을 세 번 딸깍해 고르고 <b>Ctrl + X</b>(잘라 내기)! 원래 자리에서 빠져서, 붙인 곳으로 옮겨 가요.' },
                { text: '맨 처음 할 일을 세 번 딸깍 → Ctrl + X → “1.” 옆 빈칸 두 번 딸깍 → Ctrl + V.' }],
        learn: '<b>Ctrl + X</b> 잘라 내기 = 옮기기.<br>복사(C)는 원래 자리에 남고, 잘라 내기(X)는 원래 자리에서 빠져요.',
        thanks: '다시 안 치고 순서만 쏙쏙 바꿨어요!'
      },
      {
        id: 'clip-5', drill: 'clipCode', desk: true, practice: true, role: '복붙 연습 과제', skill: '코드·주소 옮기기', student: '나래', seat: 9, face: '👧', faceBg: '#ECE6FA',
        call: '수업 참여 코드를 옮겨 적는데\n0이랑 O가 헷갈려서 자꾸 틀려요!', time: 120,
        hints: [{ text: '코드·주소는 손으로 치지 말고 복사해요. 그런데 <b>- . /</b> 나 띄어쓰기가 있으면 두 번 딸깍은 중간에서 끊겨요. <b>세 번 딸깍</b>으로 줄 통째로!' },
                { text: '코드 줄을 세 번 딸깍 → Ctrl + C → 빈칸 두 번 딸깍 → Ctrl + V.' }],
        learn: '코드·주소·번호는 <b>복사해서 붙이면</b> 한 글자도 안 틀려요.<br>두 번 딸깍은 <b>- . / 띄어쓰기</b>에서 끊기니, 줄 통째로(세 번 딸깍) 골라요.',
        thanks: '한 번에 들어갔어요! 0이랑 O 걱정 끝.'
      },
      {
        id: 'clip-6', drill: 'clipForm', desk: true, practice: true, role: '복붙 연습 과제', skill: '골라 쓰기', student: '은호', seat: 3, face: '🧑', faceBg: '#FFF0C2',
        call: '안내문을 보고 신청서를 채워야 해요.\n어디는 낱말, 어디는 문장 일부라 헷갈려요!', time: 160,
        hints: [{ text: '낱말 하나면 <b>두 번 딸깍</b>, 줄 전체면 <b>세 번 딸깍</b>, 줄의 일부만이면 <b>끌어서</b> 골라요.' },
                { text: '날짜와 문의할 분은 필요한 부분만 처음부터 끝까지 끌어요. 이름표와 괄호 속 글은 빼고요!' }],
        learn: '낱말 → <b>두 번 딸깍</b> · 한 줄 → <b>세 번 딸깍</b> · 일부만 → <b>끌기</b>.<br>알맞은 방법을 고르면 빠르고 정확해요.',
        thanks: '신청서 완성! 하나도 안 틀렸어요.'
      },
      {
        id: 'clip-7', drill: 'clipRace', desk: true, practice: true, timed: true, role: '복붙 연습 과제', skill: '⏱ 시간 도전', student: '지민', seat: 11, face: '🧑‍🎓', faceBg: '#FFD9CF',
        call: '복붙 달인 시험이래요!\n여섯 칸을 얼마나 빨리 채울 수 있을까요?', time: 150,
        hints: [{ text: '낱말은 두 번, 문장·코드는 세 번 딸깍. 왼손은 Ctrl 위에 두고 C, V 를 번갈아!' },
                { text: '고르기 → Ctrl + C → 빈칸 두 번 딸깍 → Ctrl + V. 이걸 여섯 번!' }],
        learn: '고르기 → <b>Ctrl + C</b> → 붙일 곳 고르기 → <b>Ctrl + V</b>.<br>할 때마다 글이 바뀌어요. 다시 해서 최고 기록을 깨 봐요!',
        thanks: '와, 진짜 빠르다! 복붙 달인 인정!'
      }
    ],

    // 종합 출동: 여러 구역에서 배운 것을 함께 써야 풀리는 복합 사건. 할 일 목록 대신 사건 수첩에 찾은 것이 쌓인다.
    rush: [
      {
        id: 'rush-1', student: '도하', seat: 8, face: '🧑‍🎓', faceBg: '#FFE3EC', then: 'caseSnip',
        call: '오류 화면을 선생님께 보내야 하는데\n모니터에 “신호 없음”만 떠요!',
        init: { cables: { hdmi: 'mb-hdmi' } }, good: { mouse: 'mb-usb1', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 200,
        win: desktop,
        idle: '문제가 하나만은 아닐 수 있어요. 모니터 불빛, 본체 뒤 선, 화면을 하나씩 살펴봐요.',
        steps: [
          { t: '모니터 선을 <b>그래픽카드</b> 구멍으로 옮기기', sim: (st) => !!st.cables.hdmi && st.cables.hdmi.startsWith('gpu-'),
            hints: [{ text: '모니터 불빛이 깜빡이면 켜졌지만 화면 신호가 안 온다는 뜻이에요. 본체 뒤 <b>모니터 선</b>을 살펴봐요.' },
                    { text: 'HDMI 선이 위쪽 <b>메인보드</b> 구멍에 있어요. 그래픽카드가 있으면 아래쪽 <b>그래픽카드</b> 구멍으로!', target: 'viewBack' }] },
          { t: '<b>Win + Shift + S</b> 로 오류 창 찍기', desk: (os) => !!(os.clip && os.clip.type === 'image' && os.clip.ok) || !!os.flags.pasted,
            hints: [{ text: '오류 창을 말로 설명하기보다 <b>사진으로 찍어</b> 보내면 선생님이 바로 알아요. 화면 캡처 단축키는?' },
                    { text: '<b>Win + Shift + S</b> 를 누르고, 오류 창을 덮도록 끌어요.' }] },
          { t: '게시판에 <b>Ctrl + V</b> 로 붙여 넣고 올리기', desk: (os) => !!os.flags.sent,
            hints: [{ text: '찍은 사진은 눈에 안 보여도 기억돼 있어요. 게시판 글쓰기 칸에 붙여 볼까요?' },
                    { text: '글쓰기 칸을 누르고 <b>Ctrl + V</b>, 그다음 <b>올리기</b>!' }] }
        ],
        learn: '“신호 없음”은 본체 쪽 문제부터! 그래픽카드가 있으면 모니터 선은 <b>그래픽카드</b> 구멍에.<br>오류 화면은 <b>Win + Shift + S</b> 로 찍어 <b>Ctrl + V</b> 로 붙여 보내요.',
        thanks: '선 하나 옮기고 사진까지! 선생님이 바로 고쳐 주셨어요.'
      },
      {
        id: 'rush-2', student: '소윤', seat: 4, face: '👩‍🎓', faceBg: '#FFF0C2', then: 'caseTrash',
        call: '모둠 보고서를 열어야 하는데 컴퓨터가 꿈쩍도 안 해요!\n어제 누가 청소하면서 정리했대요…',
        init: { psu: false, pcOn: false }, time: 200,
        win: desktop,
        idle: '누가 “정리”했다면 바뀐 곳이 여러 군데일 수 있어요. 불빛부터 하나씩 살펴봐요.',
        steps: [
          { t: '본체 뒤 <b>파워 스위치</b>를 I 로 켜기', sim: (st) => st.psu !== false,
            hints: [{ text: '본체 버튼을 눌러도 조용하다면, 전기가 본체 <b>안으로</b> 들어가는 곳을 살펴봐요. 본체 뒤!' },
                    { text: '전원선 옆 <b>파워 스위치</b>가 O(꺼짐)예요. <b>I</b> 로 켜요.', target: 'viewBack' }] },
          { t: '본체 <b>전원 버튼</b> 짧게 누르기', sim: (st, d) => d.pcRunning,
            hints: [{ text: '이제 본체에 전기는 들어와요. 그다음은요?' },
                    { text: '앞에서 본체 <b>전원 버튼</b>을 짧게 딸깍!', target: 'pcPower' }] },
          { t: '<b>휴지통</b>에서 모둠 보고서 복원하기', desk: (os) => os.fs.desktop.includes('모둠 보고서.hwp'),
            hints: [{ text: '바탕화면에 보고서가 없어요. 지운 파일은 바로 사라지지 않고 어디로 갈까요?' },
                    { text: '<b>휴지통</b>을 두 번 눌러 열고, 모둠 보고서를 오른쪽 클릭 → <b>복원</b>. (비우기는 절대 안 돼요!)' }] },
          { t: '모둠 보고서 열기', desk: (os) => !!os.flags.opened,
            hints: [{ text: '보고서가 제자리로 돌아왔어요. 이제 열어 봐요.' },
                    { text: '바탕화면의 <b>모둠 보고서</b>를 두 번 딸깍!' }] }
        ],
        learn: '본체 뒤 <b>파워 스위치</b>가 O 면 버튼을 눌러도 안 켜져요. I 로 켜고 앞 버튼!<br>지운 파일은 <b>휴지통</b>에 남아요. 오른쪽 클릭 → <b>복원</b>하면 원래 자리로.',
        thanks: '스위치에 휴지통까지… 발표 살았어요!'
      },
      {
        id: 'rush-3', student: '윤아', seat: 9, face: '👧', faceBg: '#DCEBFA', then: 'caseDown',
        call: '선생님이 학습지를 올리셨대요.\n와이파이가 고장인지 저만 하나도 안 보여요!',
        init: { net: { stale: true, newPost: '[학습지] 과학 학습지 — 내려받아 풀어 오세요' }, cables: { lan: null } }, loose: ['lan'],
        good: { hdmi: 'gpu-hdmi', mouse: 'mb-usb1', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 220,
        win: (st, d) => d.screen === 'desktop' && d.net === 'ok' && st.net.shown === 'ok',
        idle: '“와이파이 고장”이 정말일까요? 화면 아래 연결 아이콘, 공유기, 본체 뒤를 살펴봐요.',
        steps: [
          { t: '빠진 <b>랜선</b> 꽂기 (와이파이 문제가 아니었어요)', sim: (st) => st.cables.lan === 'mb-lan',
            hints: [{ text: '연결 아이콘과 공유기 불빛을 봐요. 이 컴퓨터는 와이파이가 아니라 무엇으로 인터넷에 이어져 있을까요?' },
                    { text: '<b>랜선</b>이 빠졌어요. 뒤에서 보기에서 노란 랜선을 본체의 랜선 구멍에!', target: 'viewBack' }] },
          { t: '<b>새로고침</b>(F5)으로 새 글 받기', sim: (st) => st.net.shown === 'ok',
            hints: [{ text: '인터넷은 이어졌는데 학습지 글이 안 보여요. 이 화면은 <b>언제</b> 열어 둔 걸까요?' },
                    { text: '화면을 크게 열고 <b>↻</b>(또는 F5)를 눌러요.', target: 'reload' }] },
          { t: '받은 파일이 가는 <b>다운로드</b> 폴더 찾기', desk: (os) => !!os.flags.downSeen,
            hints: [{ text: '학습지를 받았다는데 어디 있을까요? 인터넷에서 받은 파일이 가는 폴더가 따로 있어요.' },
                    { text: '<b>📁 파일 탐색기</b>를 열고 <b>⬇️ 다운로드</b> 폴더!' }] },
          { t: '과학 학습지 열기', desk: (os) => !!os.flags.opened,
            hints: [{ text: '찾았으면 열어 봐요.' }, { text: '<b>과학 학습지</b>를 두 번 딸깍!' }] }
        ],
        learn: '“와이파이 고장”이 아니라 <b>랜선</b>이 빠졌던 거예요. 열어 둔 화면은 <b>F5</b>로 새로 받아요.<br>인터넷에서 받은 파일은 <b>다운로드</b> 폴더로 가요.',
        thanks: '와이파이 탓이 아니었네! 학습지 찾았어요.'
      },
      {
        id: 'rush-4', student: '지후', seat: 12, face: '🧑', faceBg: '#E6F5EE', then: 'caseResearch',
        call: '조사 보고서를 이번 시간에 끝내야 하는데\n컴퓨터가 말을 안 들어요!',
        init: { cables: { mouse: null } }, loose: ['mouse'], good: { hdmi: 'gpu-hdmi', keyboard: 'mb-usb2', pcpower: 'pc-power', monpower: 'tap2' }, time: 260,
        win: (st, d) => d.screen === 'desktop' && d.mouseOk,
        idle: '화면은 나오는데 “말을 안 듣는다”면? 손으로 쓰는 것들부터 살펴봐요.',
        steps: [
          { t: '빠진 <b>마우스 선</b>을 USB 구멍에 꽂기', sim: (st, d) => d.mouseOk,
            hints: [{ text: '화면은 잘 나와요. 화면을 다루는 <b>마우스</b>는 어디에 이어져 있을까요?' },
                    { text: '마우스 선이 빠져 있어요. 뒤에서 보기에서 <b>USB 구멍</b>에 꽂아요.', target: 'viewBack' }] },
          { t: '자료와 메모장을 화면 <b>반씩</b> 나란히 놓기', desk: (os) => { const b = os.wins.browser, n = os.wins.note; return !!(b && n && !b.min && !n.min && !b.max && !n.max && b.snap && n.snap && b.snap !== n.snap); },
            hints: [{ text: '창이 겹쳐서 자료를 보며 쓰기 힘들어요. 두 창을 나란히 놓을 수 없을까요?' },
                    { text: '메모장에서 <b>Win + →</b>, 브라우저에서 <b>Win + ←</b>. 제목 표시줄을 화면 끝까지 끌어도 돼요.' }] },
          { t: '제안 문장을 <b>복사</b>해 메모장에 <b>붙여넣기</b>', desk: (os) => !!os.wins.note && os.wins.note.text.includes('신호 시간을 30초로'),
            hints: [{ text: '자료의 제안 문장을 그대로 옮겨야 해요. 한 글자씩 치지 않아도 되는 방법은?' },
                    { text: '문장을 끌어서(또는 세 번 딸깍해) 고르고 <b>Ctrl + C</b>, 메모장을 누르고 <b>Ctrl + V</b>.' }] },
          { t: '<b>Ctrl + S</b> 로 저장하기', desk: (os) => !!os.wins.note && os.wins.note.text.includes('신호 시간을 30초로') && !os.wins.note.dirty,
            hints: [{ text: '메모장 제목 앞에 * 가 생겼어요. 무슨 뜻일까요?' }, { text: '메모장에서 <b>Ctrl + S</b>!' }] }
        ],
        learn: '마우스가 안 되면 먼저 <b>선</b>부터! 자료는 <b>Win + ← / →</b> 로 나란히 놓고,<br><b>Ctrl + C · V</b> 로 옮긴 뒤 <b>Ctrl + S</b> 로 저장해요.',
        thanks: '마우스 고치고 보고서까지 끝! 시간 남았어요.'
      },
      {
        id: 'rush-5', student: '시우', seat: 11, face: '🧒', faceBg: '#FFE3B8', then: 'caseMove',
        call: '체험학습 사진을 USB에 다 옮겨 가야 하는데\n컴퓨터가 완전 먹통이에요!',
        init: { monOn: false, cables: { keyboard: null } }, loose: ['keyboard'], good: { hdmi: 'gpu-hdmi', mouse: 'mb-usb1', pcpower: 'pc-power', monpower: 'tap2' }, time: 260,
        win: (st, d) => d.screen === 'desktop' && d.keyboardOk,
        idle: '“완전 먹통”이라도 하나씩 보면 달라요. 본체 불빛, 모니터 불빛, 키보드·마우스를 살펴봐요.',
        steps: [
          { t: '<b>모니터 전원</b> 켜기', sim: (st, d) => d.monitorOn,
            hints: [{ text: '본체 불빛과 모니터 불빛을 견줘 봐요. 둘의 전원은 따로예요!' },
                    { text: '모니터 불빛이 꺼져 있어요. 모니터 오른쪽 아래 <b>전원 버튼</b>!', target: 'monPower' }] },
          { t: '빠진 <b>키보드 선</b>을 USB 구멍에 꽂기', sim: (st, d) => d.keyboardOk,
            hints: [{ text: '사진을 한꺼번에 옮기려면 단축키를 쓸 텐데… 키보드는 잘 이어져 있나요?' },
                    { text: '키보드 선이 빠져 있어요. 뒤에서 보기에서 <b>USB 구멍</b>에 꽂아요.', target: 'viewBack' }] },
          { t: '사진 6장 <b>모두 고르기</b> (Ctrl + A 또는 끌어서)', desk: (os) => !!os.flags.all || os.fsel.size === 6,
            hints: [{ text: '하나씩 옮기면 팔 빠져요. 사진을 한꺼번에 고르는 방법은?' },
                    { text: '사진 폴더에서 <b>Ctrl + A</b>. 빈 곳부터 사진을 모두 덮게 끌어도 돼요.' }] },
          { t: '<b>USB</b>로 옮기기 (잘라 내기 · 붙여넣기)', desk: (os) => ['체험학습1.png', '체험학습2.png', '체험학습3.png', '체험학습4.png', '체험학습5.png', '체험학습6.png'].every(n => os.fs.usb.includes(n)) && !os.fs.pics.length,
            hints: [{ text: '복사(C)하면 사진 폴더에도 남아요. 옮기려면?' },
                    { text: '<b>Ctrl + X</b> → 왼쪽 <b>💾 USB</b> 열기 → <b>Ctrl + V</b>. 고른 사진을 USB 로 끌어 놓아도 돼요.' }] }
        ],
        learn: '“먹통”도 하나씩! 모니터와 본체는 <b>전원이 따로</b>, 키보드는 <b>선</b>부터 확인.<br><b>Ctrl + A</b>(또는 끌어서) 모두 고르고 <b>Ctrl + X · V</b> 로 옮겨요.',
        thanks: '화면, 키보드, 사진까지 한 번에! 고마워요.'
      }
    ]
  };

  /* 수리 맡기기를 누르면 수리 기사님이 처음 상태부터 직접 고치는 모습을 보여 준다.
   * view: 앞/뒤 보기 버튼 · hot: 그림 속 누를 곳 · plug: [선, 구멍] 끌어서 꽂기
   * ui: 크게 본 화면·도구 버튼 (dbl 이면 두 번 클릭) · look: 살펴보기 · wait: 기다리기 */
  const B = { view: 'back', say: '먼저 <b>뒤에서 보기</b>로 본체 뒤를 봐요.' };
  const F = { view: 'front', say: '<b>앞에서 보기</b>로 돌아와요.' };
  const OPEN = { hot: 'screen', say: '화면을 눌러 <b>크게</b> 봐요.' };
  const FIXES = {
    'power-1': [{ hot: 'monPower', say: '모니터 아래 <b>모니터 전원 버튼</b>을 눌러요.' }],
    'power-2': [{ hot: 'pcPower', say: '본체 앞 <b>전원 버튼</b>을 짧게 한 번 눌러요.' }, { wait: 2600, say: '켜지는 동안 잠깐 기다려요…' }],
    'power-3': [{ hot: 'tap', say: '멀티탭 <b>스위치</b>가 꺼져 있어요. 먼저 켜요.' }, { hot: 'pcPower', say: '이제 본체 <b>전원 버튼</b>을 짧게 눌러요.' }, { wait: 2600, say: '켜지는 동안 잠깐 기다려요…' }],
    'power-4': [{ hot: 'keyboard', say: '불빛이 깜빡이면 잠든 거예요. <b>키보드</b>를 아무거나 눌러 깨워요.' }],
    'power-5': [B, { plug: ['monpower', 'tap3'], say: '바닥에 빠진 <b>모니터 전원선</b>을 멀티탭 빈 구멍에 꽂아요.' }, F],
    'power-6': [OPEN, { ui: '#os-save', say: '글이 남아 있으면 먼저 <b>저장</b>해요.' }, { ui: '#os-startbtn', say: '<b>시작</b> 단추를 눌러요.' },
      { ui: '#os-power', say: '<b>전원</b> 단추를 눌러요.' }, { ui: '[data-os=shutdown]', say: '<b>시스템 종료</b>를 눌러요.' }, { wait: 2600, say: '컴퓨터가 스스로 꺼질 때까지 기다려요…' }],
    'power-7': [B, { hot: 'psu', say: '전원선 옆 <b>파워 스위치</b>가 O(꺼짐)예요. <b>I</b> 쪽으로 켜요.' }, F,
      { hot: 'pcPower', say: '앞에서 본체 <b>전원 버튼</b>을 짧게 눌러요.' }, { wait: 2600, say: '켜지는 동안 잠깐 기다려요…' }],
    'connect-1': [B, { plug: ['hdmi', 'gpu-hdmi'], say: '빠진 <b>HDMI 선</b>을 아래쪽 <b>그래픽카드</b> HDMI 구멍에 꽂아요.' }, F],
    'connect-2': [B, { plug: ['hdmi', 'gpu-hdmi'], say: 'HDMI 선이 <b>메인보드</b>(위쪽)에 꽂혀 있어요. 아래쪽 <b>그래픽카드</b> 구멍으로 옮겨요.' }, F],
    'connect-3': [B, { plug: ['hdmi', 'mb-hdmi'], say: '그래픽카드가 없어요. HDMI 선을 위쪽 <b>메인보드</b> 구멍에 꽂아요.' }, F],
    'connect-4': [B, { plug: ['mouse', 'mb-usb1'], say: '<b>마우스 선</b>을 USB 구멍에 꽂아요.' }, { plug: ['keyboard', 'mb-usb2'], say: '<b>키보드 선</b>도 다른 USB 구멍에 꽂아요.' }, F],
    'connect-5': [B, { plug: ['headset', 'jack-green'], say: '이어폰이 <b>분홍</b>(마이크)에 꽂혀 있어요. <b>초록</b> 구멍으로 옮겨요.' }, F],
    'connect-6': [{ hot: 'monInput', say: '모니터 <b>입력 단추</b>를 눌러 꽂은 선(HDMI)에 맞춰요.' }],
    'connect-7': [B, { plug: ['pcpower', 'pc-power'], say: '<b>본체 전원선</b>을 본체 전원 구멍에 꽂아요.' }, { plug: ['monpower', 'tap2'], say: '<b>모니터 전원선</b>을 멀티탭에 꽂아요.' },
      { plug: ['hdmi', 'gpu-hdmi'], say: '<b>HDMI 선</b>을 그래픽카드 구멍에 꽂아요.' }, { plug: ['mouse', 'mb-usb1'], say: '<b>마우스 선</b>을 USB 구멍에 꽂아요.' },
      { plug: ['keyboard', 'mb-usb2'], say: '<b>키보드 선</b>도 USB 구멍에 꽂아요.' }, F, { hot: 'pcPower', say: '마지막으로 본체 <b>전원 버튼</b>을 짧게 눌러요.' }, { wait: 2600, say: '켜지는 동안 잠깐 기다려요…' }],
    'window-1': [{ el: 'tb-note', say: '창은 꺼진 게 아니라 아래 <b>작업 표시줄</b>로 내려가 있어요. <b>📝 메모장</b> 단추를 눌러요.' }, { wait: 800, say: '돌아왔어요!' }],
    'window-2': [{ el: 'tb-browser', say: '브라우저는 큰 창 <b>뒤에</b> 숨어 있어요. 작업 표시줄의 <b>🧭 브라우저</b>를 눌러 맨 앞으로!' }, { wait: 800, say: '맨 앞으로 왔어요!' }],
    'window-3': [{ el: 'btn-max-note', say: '오른쪽 위 <b>▢(최대화)</b>를 눌러 화면 가득 키워요.' }, { wait: 800, say: '글이 다 보여요!' }],
    'window-4': [{ el: 'title-note', act: 'drag', by: [-400, 0], say: '맨 위 <b>제목 표시줄</b>을 누른 채 왼쪽으로 끌어 와요.' }, { el: 'btn-close-note', say: '이제 ✕ 가 보여요. 눌러서 닫아요.' }, { wait: 600, say: '' }],
    'window-5': [{ el: 'tb-explorer', say: '작업 표시줄의 <b>📁 파일 탐색기</b>를 열어요.' }, { el: 'side-down', say: '받은 파일은 <b>⬇️ 다운로드</b> 폴더로 가요.' },
      { el: 'file-과학 학습지.hwp', act: 'dbl', say: '<b>과학 학습지</b>를 두 번 딸깍!' }, { wait: 600, say: '' }],
    'window-6': [{ el: 'note-file', say: '메모장의 <b>파일</b> 메뉴를 열어요.' }, { el: 'menu-saveas', say: '<b>다른 이름으로 저장</b>을 눌러요.' },
      { el: 'dlg-side-docs', say: '저장 위치가 <b>다운로드</b>예요! 왼쪽에서 <b>📄 문서</b>로 바꿔요.' }, { el: 'dlg-save', say: '위치가 문서인 걸 확인하고 <b>저장</b>!' }, { wait: 600, say: '' }],
    'window-7': [{ el: 'icon-trash', act: 'dbl', say: '지운 파일은 <b>휴지통</b>에 있어요. 두 번 딸깍!' }, { el: 'file-수학 숙제.hwp', act: 'right', say: '수학 숙제를 <b>오른쪽 클릭</b>해요.' },
      { el: 'menu-restore', say: '<b>복원</b>을 눌러요. (비우기는 절대 안 돼요!)' }, { wait: 800, say: '바탕화면으로 돌아왔어요!' }],
    'window-8': [{ el: 'title-browser', act: 'drag', by: [-420, 40], say: '브라우저 <b>제목 표시줄</b>을 잡고 화면 <b>왼쪽 끝</b>까지 끌어요. 반투명한 자리가 보이면 손을 떼요.' },
      { el: 'title-note', act: 'drag', by: [420, 20], say: '메모장은 <b>오른쪽 끝</b>까지!' }, { wait: 800, say: '반쪽씩 나란히 놓였어요!' }],
    'keys-1': [{ el: 'quote-first', act: 'drag', to: 'quote-last', say: '문장 처음부터 끝까지 <b>끌어서</b> 파랗게 골라요.' },
      { el: 'key-ControlLeft', say: '<b>Ctrl</b> 을 켜고(진짜 키보드는 누른 채)…' }, { el: 'key-KeyC', say: '<b>C</b>! 복사했어요. 눈에는 안 보여도 기억해 둬요.' },
      { el: 'title-note', say: '붙일 곳, <b>메모장</b>을 눌러요.' }, { el: 'key-ControlLeft', say: '다시 <b>Ctrl</b>…' }, { el: 'key-KeyV', say: '<b>V</b>! 붙여넣기.' }, { wait: 800, say: '똑같이 옮겨졌어요!' }],
    'keys-2': [{ el: 'key-ControlLeft', say: '되돌리기는 <b>Ctrl + Z</b>.' }, { el: 'key-KeyZ', say: '<b>Z</b>! 한 걸음 돌아갔어요.' },
      { el: 'key-ControlLeft', say: '아직이에요. 한 번 더 <b>Ctrl</b>…' }, { el: 'key-KeyZ', say: '<b>Z</b>! 다 돌아왔어요.' }, { wait: 800, say: '' }],
    'keys-3': [{ el: 'key-ControlLeft', say: '저장은 <b>Ctrl + S</b>.' }, { el: 'key-KeyS', say: '<b>S</b>! 제목 앞 * 가 사라져요.' }, { wait: 800, say: '' }],
    'keys-4': [{ el: 'key-ControlLeft', say: '사진 폴더에서 <b>Ctrl + A</b> — 모두 고르기.' }, { el: 'key-KeyA', say: '<b>A</b>! 다 파래졌어요.' },
      { el: 'key-ControlLeft', say: '<b>Ctrl + X</b> — 잘라 내기(옮길 준비).' }, { el: 'key-KeyX', say: '<b>X</b>!' },
      { el: 'side-usb', say: '왼쪽에서 <b>💾 USB</b> 를 열고' }, { el: 'key-ControlLeft', say: '<b>Ctrl + V</b> — 붙여넣기.' }, { el: 'key-KeyV', say: '<b>V</b>!' }, { wait: 800, say: '' }],
    'keys-5': [{ el: 'key-MetaLeft', say: '<b>⊞ Win</b> 키를 켜고…' }, { el: 'key-KeyD', say: '<b>D</b>! 창이 모두 내려가고 바탕화면이 보여요.' },
      { el: 'icon-수행평가.hwp', act: 'dbl', say: '<b>수행평가</b>를 두 번 딸깍!' }, { wait: 800, say: '' }],
    'keys-6': [{ el: 'key-AltLeft', say: '<b>Alt</b> 를 켜고(진짜 키보드는 누른 채)…' }, { el: 'key-Tab', say: '<b>Tab</b>! 열린 창 목록이 나와요.' },
      { el: 'key-Tab', say: '한 번 더 <b>Tab</b> — 메모장으로 이동.' }, { el: 'key-AltLeft', say: '<b>Alt</b> 를 놓으면 그 창으로 가요.' }, { wait: 800, say: '' }],
    'keys-7': [{ el: 'key-MetaLeft', say: '화면 캡처는 <b>Win + Shift + S</b>.' }, { el: 'key-ShiftLeft', say: '<b>Shift</b> 도 켜고' }, { el: 'key-KeyS', say: '<b>S</b>! 화면이 어두워지면 찍을 준비 끝.' },
      { el: 'snip-a', act: 'drag', to: 'snip-b', say: '오류 창을 덮도록 <b>끌어서</b> 찍어요.' }, { el: 'board-box', say: '게시판 글쓰기 칸을 누르고' },
      { el: 'key-ControlLeft', say: '<b>Ctrl + V</b> 로' }, { el: 'key-KeyV', say: '붙여넣기!' }, { el: 'board-send', say: '<b>올리기</b>!' }, { wait: 800, say: '' }],
    'keys-8': [{ el: 'key-MetaLeft', say: '맨 앞 메모장에서 <b>⊞ Win</b> 을 켜고…' }, { el: 'key-ArrowRight', say: '<b>→</b>! 오른쪽 반쪽에 붙어요.' },
      { el: 'title-browser', say: '이제 <b>브라우저</b>를 눌러 앞으로 가져와요.' }, { el: 'key-MetaLeft', say: '다시 <b>Win</b>…' }, { el: 'key-ArrowLeft', say: '<b>←</b>! 왼쪽 반쪽.' }, { wait: 800, say: '' }],
    'net-1': [B, { plug: ['lan', 'mb-lan'], say: '와이파이 문제가 아니에요. 빠진 <b>랜선</b>을 본체 랜선 구멍에 꽂아요.' }, F, { wait: 1200, say: '인터넷이 다시 이어졌어요!' }],
    'net-2': [OPEN, { ui: '#os-bricon', dbl: true, say: '인터넷은 멀쩡해요. 닫힌 <b>브라우저</b>를 두 번 눌러 다시 열어요.' }, { wait: 900, say: '다시 열렸어요!' }],
    'net-3': [OPEN, { ui: '#os-reload', say: '화면이 옛날 그대로예요. <b>↻ 새로고침</b>(또는 F5)을 눌러요.' }, { wait: 900, say: '새 글이 보여요!' }],
    'net-4': [OPEN, { ui: '[data-site=search]', say: '학교 누리집만 안 돼요. <b>다른 사이트</b>를 열어 봐요.' }, { wait: 900, say: '다른 사이트는 열려요. 그 사이트만 점검 중이었어요.' }],
    'net-5': [OPEN, { ui: '#os-neticon', say: '아이콘이 ✈️ 예요. <b>연결 아이콘</b>을 눌러요.' }, { ui: '#os-tair', say: '<b>비행기 모드</b>를 꺼요.' }, { wait: 1200, say: '와이파이에 다시 이어졌어요!' }],
    'net-6': [{ hot: 'router', say: '집 <b>공유기 전원</b>을 꺼요.' }, { wait: 3300, say: '조금 기다려요… (하나, 둘, 셋)' }, { hot: 'router', say: '다시 <b>켜요</b>.' }, { wait: 4600, say: '공유기가 켜지는 동안 기다려요…' }],
    'net-7': [{ look: 'others', say: '먼저 <b>옆 친구 기기</b>도 안 되는지 봐요. 친구도 안 돼요!' }, { ui: '#t-tell', say: '모두 안 되면 학교 밖 인터넷 문제예요. <b>선생님께 알리기</b>!' }, { wait: 600, say: '' }],
    // 종합 출동: 본체 쪽 → { phase: 'desk' } 로 화면 속에 들어가 → 화면 속 일
    'rush-1': [B, { plug: ['hdmi', 'gpu-hdmi'], say: 'HDMI 선이 <b>메인보드</b>(위쪽)에 있어요. 아래쪽 <b>그래픽카드</b> 구멍으로 옮겨요.' }, F, { wait: 1400, say: '화면이 나왔어요! 이제 화면 속 일.' }, { phase: 'desk', say: '' },
      { el: 'key-MetaLeft', say: '오류 창을 찍어요. <b>Win + Shift + S</b>.' }, { el: 'key-ShiftLeft', say: '<b>Shift</b> 도 켜고' }, { el: 'key-KeyS', say: '<b>S</b>! 화면이 어두워지면 찍을 준비 끝.' },
      { el: 'snip-a', act: 'drag', to: 'snip-b', say: '오류 창을 덮도록 <b>끌어서</b> 찍어요.' }, { el: 'board-box', say: '게시판 글쓰기 칸을 누르고' },
      { el: 'key-ControlLeft', say: '<b>Ctrl + V</b> 로' }, { el: 'key-KeyV', say: '붙여넣기!' }, { el: 'board-send', say: '<b>올리기</b>!' }, { wait: 800, say: '' }],
    'rush-2': [B, { hot: 'psu', say: '전원선 옆 <b>파워 스위치</b>가 O(꺼짐)예요. <b>I</b> 로 켜요.' }, F,
      { hot: 'pcPower', say: '앞에서 본체 <b>전원 버튼</b>을 짧게 눌러요.' }, { wait: 3000, say: '켜지는 동안 잠깐 기다려요…' }, { phase: 'desk', say: '' },
      { el: 'icon-trash', act: 'dbl', say: '바탕화면에 보고서가 없어요. 지운 파일은 <b>휴지통</b>에! 두 번 딸깍.' }, { el: 'file-모둠 보고서.hwp', act: 'right', say: '모둠 보고서를 <b>오른쪽 클릭</b>해요.' },
      { el: 'menu-restore', say: '<b>복원</b>을 눌러요.' }, { el: 'btn-min-explorer', say: '파일 탐색기는 잠깐 내려 두고' }, { el: 'icon-모둠 보고서.hwp', act: 'dbl', say: '돌아온 <b>모둠 보고서</b>를 두 번 딸깍!' }, { wait: 800, say: '' }],
    'rush-3': [B, { plug: ['lan', 'mb-lan'], say: '와이파이 문제가 아니에요. 빠진 <b>랜선</b>을 본체 랜선 구멍에 꽂아요.' }, F, { wait: 1000, say: '' }, OPEN,
      { ui: '#os-reload', say: '열어 둔 화면은 그대로예요. <b>↻ 새로고침</b>(또는 F5)!' }, { wait: 1600, say: '학습지 글이 보여요!' }, { phase: 'desk', say: '' },
      { el: 'tb-explorer', say: '받은 파일을 찾으러 <b>📁 파일 탐색기</b>를 열어요.' }, { el: 'side-down', say: '받은 파일은 <b>⬇️ 다운로드</b> 폴더로 가요.' },
      { el: 'file-과학 학습지.hwp', act: 'dbl', say: '<b>과학 학습지</b>를 두 번 딸깍!' }, { wait: 600, say: '' }],
    'rush-4': [B, { plug: ['mouse', 'mb-usb1'], say: '<b>마우스 선</b>이 빠져 있어요. USB 구멍에 꽂아요.' }, F, { wait: 1200, say: '이제 화면을 다룰 수 있어요.' }, { phase: 'desk', say: '' },
      { el: 'key-MetaLeft', say: '맨 앞 메모장에서 <b>⊞ Win</b>…' }, { el: 'key-ArrowRight', say: '<b>→</b>! 오른쪽 반쪽.' },
      { el: 'title-browser', say: '<b>브라우저</b>를 눌러 앞으로 가져와요.' }, { el: 'key-MetaLeft', say: '다시 <b>Win</b>…' }, { el: 'key-ArrowLeft', say: '<b>←</b>! 왼쪽 반쪽. 나란히 놓였어요.' },
      { el: 'quote-first', act: 'drag', to: 'quote-last', say: '제안 문장을 처음부터 끝까지 <b>끌어서</b> 골라요.' }, { el: 'key-ControlLeft', say: '<b>Ctrl</b>…' }, { el: 'key-KeyC', say: '<b>C</b>! 복사.' },
      { el: 'title-note', say: '붙일 곳, <b>메모장</b>을 눌러요.' }, { el: 'key-ControlLeft', say: '<b>Ctrl</b>…' }, { el: 'key-KeyV', say: '<b>V</b>! 붙여넣기.' },
      { el: 'key-ControlLeft', say: '마지막으로 <b>Ctrl</b>…' }, { el: 'key-KeyS', say: '<b>S</b>! 저장해서 * 가 사라져요.' }, { wait: 800, say: '' }],
    'rush-5': [{ hot: 'monPower', say: '모니터 불빛이 꺼져 있어요. <b>모니터 전원 버튼</b>!' }, B, { plug: ['keyboard', 'mb-usb2'], say: '<b>키보드 선</b>이 빠져 있어요. USB 구멍에 꽂아요.' }, F, { wait: 1200, say: '' }, { phase: 'desk', say: '' },
      { el: 'key-ControlLeft', say: '사진 폴더에서 <b>Ctrl + A</b> — 모두 고르기.' }, { el: 'key-KeyA', say: '<b>A</b>! 다 파래졌어요.' },
      { el: 'key-ControlLeft', say: '<b>Ctrl + X</b> — 잘라 내기.' }, { el: 'key-KeyX', say: '<b>X</b>!' },
      { el: 'side-usb', say: '왼쪽에서 <b>💾 USB</b> 를 열고' }, { el: 'key-ControlLeft', say: '<b>Ctrl + V</b>.' }, { el: 'key-KeyV', say: '<b>V</b>!' }, { wait: 800, say: '' }]
  };
  // 복붙 연습실 시범: 지금 옮길 것(src-next)을 고르고 → 복사(또는 잘라 내기) → 빈칸(dst-next)을 두 번 딸깍 → 붙여넣기.
  // 글은 매번 바뀌어도 짚는 이름은 같다. talk: 방법이 과제마다 바뀌면 매번 말로 알려 준다. once: 한 번만 복사
  const PICK = {
    word: { act: 'dbl', say: '낱말 위를 빠르게 <b>두 번</b> 딸깍 — 낱말만 파랗게!' },
    line: { act: 'triple', say: '줄 위를 빠르게 <b>세 번</b> 딸깍 — 한 줄 통째로!' },
    drag: { act: 'drag', to: 'src-next-e', say: '필요한 부분만 처음부터 끝까지 <b>끌어서</b> 골라요.' },
    cut: { act: 'triple', say: '옮길 줄을 <b>세 번</b> 딸깍해 통째로 골라요.' }
  };
  function clipFix(hows, o) {
    o = o || {};
    const out = [];
    hows.forEach((how, i) => {
      const p = PICK[how], first = i === 0;
      if (!(o.once && !first)) {
        out.push({ el: 'src-next', act: p.act, to: p.to, say: first || o.talk ? p.say : '', wait: 600 });
        out.push({ el: 'key-ControlLeft', say: first ? (how === 'cut' ? '<b>Ctrl + X</b> — 잘라 내기(옮기기).' : '<b>Ctrl + C</b> — 복사.') : '', wait: 350 });
        out.push({ el: how === 'cut' ? 'key-KeyX' : 'key-KeyC', say: '', wait: 500 });
      }
      out.push({ el: 'dst-next', act: 'dbl', say: first ? '빈칸 <b>____</b> 을 두 번 딸깍해 고르고' : o.once && i === 1 ? '복사한 글은 남아 있어요. 다음 빈칸도 두 번 딸깍!' : '', wait: 500 });
      out.push({ el: 'key-ControlLeft', say: first ? '<b>Ctrl + V</b> — 붙여넣기!' : '', wait: 350 });
      out.push({ el: 'key-KeyV', say: '', wait: 600 });
    });
    out.push({ wait: 800, say: '' });
    return out;
  }
  Object.assign(FIXES, {
    'clip-1': clipFix(['word', 'word', 'word', 'word']),
    'clip-2': clipFix(['word', 'word', 'word', 'word'], { once: true }),
    'clip-3': clipFix(['line', 'line', 'line']),
    'clip-4': clipFix(['cut', 'cut', 'cut', 'cut']),
    'clip-5': clipFix(['line', 'line', 'line']),
    'clip-6': clipFix(['word', 'drag', 'line', 'drag'], { talk: true }),
    'clip-7': clipFix(['word', 'word', 'word', 'line', 'line', 'line'])
  });
  Object.values(MISSIONS).forEach(list => list.forEach(m => { if (FIXES[m.id]) m.fix = FIXES[m.id]; }));

  window.DATA = { ROADS, ZONES, MISSIONS };
})();
