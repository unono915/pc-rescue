# © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt)
"""글꼴 줄이기: Google Fonts 원본 TTF(OFL)에서 이 게임에 필요한 글자만 남겨 woff2 로 만든다.

남기는 글자: 자주 쓰는 한글 2,350자(KS X 1001), 한글 자모, 영문·숫자·문장 부호·화살표,
그리고 이 저장소의 js·html·css·md 에 실제로 쓰인 모든 글자.
게임 글을 고친 뒤 새 글자가 네모나 다른 글꼴로 보이면 이 스크립트를 다시 돌린다.

    pip install fonttools brotli
    python tools/subset-fonts.py <Jua-Regular.ttf> <GowunDodum-Regular.ttf>
"""
import pathlib, sys
from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
chars = set()
for lead in range(0xB0, 0xC9):           # KS X 1001 한글 2,350자
    for trail in range(0xA1, 0xFF):
        try:
            chars.add(bytes([lead, trail]).decode('euc-kr'))
        except UnicodeDecodeError:
            pass
ranges = [(0x20, 0x7E), (0xA0, 0xFF), (0x2000, 0x206F), (0x2190, 0x21FF), (0x2200, 0x22FF),
          (0x2460, 0x24FF), (0x25A0, 0x25FF), (0x3000, 0x303F), (0x3131, 0x318E), (0xFF01, 0xFF5E)]
for a, b in ranges:
    chars.update(chr(c) for c in range(a, b + 1))
for ext in ('*.js', '*.html', '*.css', '*.md'):
    for p in ROOT.rglob(ext):
        if any(part in ('production', 'node_modules', '.git', '.omc') for part in p.parts):
            continue
        chars.update(p.read_text(encoding='utf-8', errors='ignore'))
text = ''.join(sorted(c for c in chars if c.isprintable()))

for src, out in zip(sys.argv[1:3], ('Jua-Regular.woff2', 'GowunDodum-Regular.woff2')):
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.name_languages = ['*']
    opts.notdef_outline = True
    font = subset.load_font(src, opts)
    s = subset.Subsetter(opts)
    s.populate(text=text)
    s.subset(font)
    dest = ROOT / 'fonts' / out
    subset.save_font(font, str(dest), opts)
    print(dest.name, dest.stat().st_size // 1024, 'KB')
