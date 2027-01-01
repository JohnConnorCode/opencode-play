"""Download and shrink the word pictures (Microsoft Fluent Emoji 3D, MIT licence).

python3 with pillow. Run: python scripts/build-learn-art.py
Reads data/learn-words.js, writes learn-art/<word>.webp. Existing files are kept.
"""
import concurrent.futures as cf
import io
import json
from pathlib import Path
import subprocess
import urllib.parse
import urllib.request

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'learn-art'
RAW = 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/'
TREE = 'https://api.github.com/repos/microsoft/fluentui-emoji/git/trees/main?recursive=1'
NAMES = 'https://unicode.org/Public/emoji/15.1/emoji-test.txt'


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'art-build'}), timeout=60) as r:
        return r.read()


bare = lambda s: s.replace('\ufe0f', '')
words = json.loads(subprocess.check_output(['node', '-e', 'console.log(JSON.stringify(require("./data/learn-words.js").list))'], cwd=ROOT))
names = {}
for line in get(NAMES).decode().splitlines():
    if '; ' in line and '#' in line:
        glyph, _, name = line.split('# ')[1].split(' ', 2)
        names[bare(glyph)] = name.lower().replace(':', '').replace('’', '').replace('.', '')
folders = {}
for item in json.loads(get(TREE))['tree']:
    path = item['path']
    if '/3D/' in path and path.endswith('.png') and ('/Default/' in path or path.count('/') == 3):
        folders[path.split('/')[1].lower()] = path
OUT.mkdir(exist_ok=True)


def build(word):
    target = OUT / f'{word["w"]}.webp'
    if target.exists():
        return
    name = names.get(bare(word['glyph']))
    name = name or ''
    path = next((folders[n] for n in (name, name.replace('-', ' '), 'person ' + name, 'man ' + name) if n in folders), None)
    if not path:
        return f'{word["w"]} {word["glyph"]} ({name})'
    image = Image.open(io.BytesIO(get(RAW + urllib.parse.quote(path)))).convert('RGBA')
    # Trim to the artwork so every sprite really stands on the ground.
    image = image.crop(image.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox())
    image.thumbnail((240, 240), Image.LANCZOS)
    image.save(target, 'WEBP', quality=88, method=6)


with cf.ThreadPoolExecutor(8) as pool:
    missing = [m for m in pool.map(build, words) if m]
print(len(list(OUT.glob('*.webp'))), 'pictures;', 'missing:', missing or 'none')
