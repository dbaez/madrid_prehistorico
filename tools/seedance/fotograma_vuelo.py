# Fotograma del vuelo 3D -> foto realista (para fijarlo como primer fotograma de un tramo).
# Uso: python3 tools/seedance/fotograma_vuelo.py <tramo> <sufijo> <fotograma 3D> <foto de aspecto> [paleoarte]
import base64, json, os, sys
from comun import RAIZ, llamar, data_url
from prompts import VUELO_FOTO

tramo, suf, imgs = sys.argv[1], sys.argv[2], sys.argv[3:]
sal = os.path.join(RAIZ, 'docs/video/pruebas', f'vuelo_clave_{tramo}_{suf}.png' if tramo.startswith('K') else f'vuelo_{tramo}_primero_{suf}.png')
if os.path.exists(sal): raise SystemExit('Ya existe ' + sal)
cuerpo = {'model': 'google/gemini-3-pro-image', 'modalities': ['image', 'text'], 'image_config': {'aspect_ratio': '16:9', 'image_size': '1K'},
          'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': VUELO_FOTO[tramo]}] + [{'type': 'image_url', 'image_url': {'url': data_url(os.path.join(RAIZ, i))}} for i in imgs]}]}
r = llamar('/chat/completions', cuerpo)
im = r['choices'][0]['message'].get('images') or []
if not im: raise SystemExit('sin imagen: ' + json.dumps(r)[:600])
open(sal, 'wb').write(base64.b64decode(im[0]['image_url']['url'].split(',', 1)[1]))
print('guardado', os.path.relpath(sal, RAIZ), '| coste', (r.get('usage') or {}).get('cost'))
