"""Makes model files smaller without changing how they look. Run it on a .glb after exporting it:

    python tools/blender/squeeze.py assets/models/boat.glb [more.glb ...]

It stores texture positions in 2 bytes a number and surface directions in 1 (Blender writes 4 for each), and turns JPEG
pictures into WebP. The game's loader reads both as they are. Running it twice does nothing more.
shore.glb keeps full-size directions, because coast.js joins its pieces together and can only do that with plain ones.
Needs numpy and pillow."""
import io, json, os, struct, sys
import numpy as np
from PIL import Image

FLOAT, BYTE, USHORT = 5126, 5120, 5123


def squeeze(path):
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    doc, blob = json.loads(raw[20:20 + n]), raw[28 + n:]
    views, joined = doc['bufferViews'], os.path.basename(path) == 'shore.glb'
    parts = [blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]
    used = set(doc.get('extensionsUsed', []))
    for prim in (p for m in doc['meshes'] for p in m['primitives']):
        for name, i in prim['attributes'].items():
            a = doc['accessors'][i]
            if a['componentType'] != FLOAT or a.get('byteOffset') or name not in ('NORMAL', 'TEXCOORD_0'):
                continue
            wide = 3 if name == 'NORMAL' else 2
            v = np.frombuffer(parts[a['bufferView']], '<f4').reshape(-1, wide)
            assert len(v) == a['count'], 'this file mixes several lists in one block'
            if name == 'TEXCOORD_0':
                if v.min() < 0 or v.max() > 1:
                    continue  # it repeats its picture, so it needs the full range
                parts[a['bufferView']] = np.rint(v * 65535).astype('<u2').tobytes()
                a['componentType'] = USHORT
            elif not joined:
                out = np.zeros((len(v), 4), 'i1')  # the spare byte keeps each one on a 4 byte step
                out[:, :3] = np.rint(np.clip(v, -1, 1) * 127)
                parts[a['bufferView']] = out.tobytes()
                views[a['bufferView']]['byteStride'] = 4
                a['componentType'] = BYTE
            else:
                continue
            a['normalized'] = True
            a.pop('min', None), a.pop('max', None)
            used.add('KHR_mesh_quantization')
    for t in doc.get('textures', []):
        if 'source' not in t:
            continue
        im = doc['images'][t['source']]
        if im['mimeType'] == 'image/jpeg':
            out = io.BytesIO()
            Image.open(io.BytesIO(parts[im['bufferView']])).save(out, 'WEBP', quality=88, method=6)
            parts[im['bufferView']], im['mimeType'] = out.getvalue(), 'image/webp'
        if im['mimeType'] == 'image/webp':
            t.setdefault('extensions', {})['EXT_texture_webp'] = {'source': t.pop('source')}
            used.add('EXT_texture_webp')
    at, body = 0, b''
    for v, p in zip(views, parts):
        v['byteOffset'], v['byteLength'] = at, len(p)
        p += b'\0' * (-len(p) % 4)
        body += p
        at += len(p)
    doc['buffers'][0]['byteLength'] = len(body)
    if used:
        doc['extensionsUsed'] = sorted(used)
        doc['extensionsRequired'] = sorted(used)
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    done = struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(body)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(body), b'BIN\0') + body
    open(path, 'wb').write(done)
    print(f'{os.path.basename(path)}: {len(raw) // 1024} kB to {len(done) // 1024} kB')


for f in sys.argv[1:]:
    squeeze(f)
