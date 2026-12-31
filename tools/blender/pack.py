"""Makes a model file smaller to download: points as whole numbers, and its pictures squeezed harder. python pack.py <name> [quality]
Only for models that are loaded with unpack() in src/world/models.js, which turns the numbers back into metres."""
import sys, os, io, json, struct, numpy as np
from PIL import Image
NAME = sys.argv[1]; Q = int(sys.argv[2]) if len(sys.argv) > 2 else 74; F = f'{os.path.dirname(os.path.abspath(__file__))}/../../assets/models/{NAME}.glb'
b = open(F, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
if 'KHR_mesh_quantization' in j.get('extensionsUsed', []): sys.exit(f'{NAME} is packed already')
out, views = bytearray(), []; T = {5123: '<u2', 5125: '<u4', 5126: '<f4'}; W = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
def read(a): v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(data, T[a['componentType']], a['count'] * W[a['type']], o).reshape(a['count'], -1)
def put(raw, **more):
    out.extend(b'\0' * (-len(out) % 4)); views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw), **more}); out.extend(raw); return len(views) - 1
pad = lambda q: np.hstack([q, np.zeros((len(q), 1), q.dtype)])
for m in j['meshes']:
    A = [j['accessors'][p['attributes']['POSITION']] for p in m['primitives']]; k = max(float(np.abs(read(a)).max()) for a in A) / 32767; m['extras'] = {'metres': k}
    for p in m['primitives']:
        for name, i in p['attributes'].items():
            a = j['accessors'][i]; v = read(a)
            if name == 'POSITION': q = np.round(v / k).astype('<i2'); a.update(bufferView=put(pad(q).tobytes(), byteStride=8, target=34962), componentType=5122, min=q.min(0).tolist(), max=q.max(0).tolist())
            elif name == 'NORMAL': a.update(bufferView=put(pad(np.round(v * 127).astype('i1')).tobytes(), byteStride=4, target=34962), componentType=5120, normalized=True)
            else: a.update(bufferView=put(np.round(np.clip(v, 0, 1) * 65535).astype('<u2').tobytes(), byteStride=4, target=34962), componentType=5123, normalized=True); a.pop('min', 0); a.pop('max', 0)
            a.pop('byteOffset', 0)
        a = j['accessors'][p['indices']]; a.update(bufferView=put(read(a).astype('<u2' if a['componentType'] == 5123 else '<u4').tobytes(), target=34963)); a.pop('byteOffset', 0)
for i in j['images']:
    v = j['bufferViews'][i['bufferView']]; im = Image.open(io.BytesIO(data[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB'); s = io.BytesIO(); im.save(s, 'WEBP', quality=Q, method=6); i['bufferView'] = put(s.getvalue())
out.extend(b'\0' * (-len(out) % 4)); j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(out)}]
for k in ('extensionsUsed', 'extensionsRequired'): j[k] = sorted({*j.get(k, []), 'KHR_mesh_quantization'})
t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); size = 28 + len(t) + len(out)
open(F, 'wb').write(b'glTF' + struct.pack('<II', 2, size) + struct.pack('<I', len(t)) + b'JSON' + t + struct.pack('<I', len(out)) + b'BIN\0' + out); print(NAME, len(b) // 1024, '->', size // 1024, 'KB')
