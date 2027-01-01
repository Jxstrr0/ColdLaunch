"""Lets a model be seen sooner: it keeps its pictures at half their size, and the full ones go into files of their own that
the game fetches afterwards, or never, where nobody would see the difference (src/camera.js decides). Run it last of all:

    python tools/blender/split.py boat cruiser

The full pictures are assets/models/big/<model>-<picture>.webp, exactly as they were. Running it twice does nothing more.
Needs pillow."""
import io, json, os, struct, sys
from PIL import Image

MODELS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models'))

KEPT = {('shore', 'colour')}   # its stains and worn paint are gone at half the size, and you fly right up to them
MISSILES = ('kolun', 'verstak', 'zhernov', 'drover', 'tollgate', 'kingbolt')


def split(name):
    path = f'{MODELS}/{name}.glb'
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    doc, blob = json.loads(raw[20:20 + n]), raw[28 + n:]
    if 'big' in doc.get('extras', {}):
        return print(f'{name} is split already')
    views, big = doc['bufferViews'], {}
    parts = [blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]
    os.makedirs(f'{MODELS}/big', exist_ok=True)
    for im in doc['images']:
        if (name, im['name']) in KEPT:
            continue
        full = parts[im['bufferView']]
        assert im['mimeType'] == 'image/webp', 'run squeeze.py or pack.py first'
        big[im['name']] = f"{name}-{im['name'].removeprefix(name + '-')}"
        open(f"{MODELS}/big/{big[im['name']]}.webp", 'wb').write(full)
        pic, out = Image.open(io.BytesIO(full)).convert('RGB'), io.BytesIO()
        k = 4 if name in MISSILES and im['name'].endswith('normal') else 2   # a missile's dents are smaller still: on a phone nobody sees them
        pic.resize((pic.width // k, pic.height // k), Image.LANCZOS).save(out, 'WEBP', quality=86, method=6)
        parts[im['bufferView']] = out.getvalue()
    doc.setdefault('extras', {})['big'] = big
    at, body = 0, b''
    for v, p in zip(views, parts):
        v['byteOffset'], v['byteLength'] = at, len(p)
        p += b'\0' * (-len(p) % 4)
        body += p
        at += len(p)
    doc['buffers'][0]['byteLength'] = len(body)
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    done = struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(body)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(body), b'BIN\0') + body
    open(path, 'wb').write(done)
    print(f'{name}: {len(raw) // 1024} kB to {len(done) // 1024} kB')


for name in sys.argv[1:]:
    split(name)
