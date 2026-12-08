# Paso 1: fotogramas realistas con un modelo de imagen.
# Uso: python3 tools/seedance/fotograma.py <plano> <sufijo>                primer fotograma (render + paleoarte)
#      python3 tools/seedance/fotograma.py <plano> <sufijo> <primer.png>   último fotograma (edición del primero;
#                                                                          si el plano tiene 'render_final', ese render + el primero)
import json, base64, os, sys
from comun import RAIZ, llamar, data_url, saldo
from prompts import PLANOS

plano = sys.argv[1]; suf = sys.argv[2] if len(sys.argv) > 2 else 'v1'
desde = sys.argv[3] if len(sys.argv) > 3 else None
P = PLANOS[plano]
MODELO = 'google/gemini-3-pro-image'
R = lambda n: os.path.join(RAIZ, 'docs/video/planos', n + '.png')
arte = [os.path.join(RAIZ, 'docs/referencias/paleoarte', a) for a in P.get('refs', [])]
if not desde:      imagenes = [R(P.get('render', plano))] + arte
elif P.get('render_final'): imagenes = [R(P['render_final']), os.path.join(RAIZ, desde)]
else:              imagenes = [os.path.join(RAIZ, desde)] + (arte if P.get('ultimo_refs', True) else [])
cuerpo = {
    'model': MODELO, 'modalities': ['image', 'text'],
    'image_config': {'aspect_ratio': '16:9', 'image_size': '1K'},
    'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': P['ultimo' if desde else 'fotograma']}]
                  + [{'type': 'image_url', 'image_url': {'url': data_url(i)}} for i in imagenes]}],
}
r = llamar('/chat/completions', cuerpo)
imgs = r['choices'][0]['message'].get('images') or []
if not imgs:
    raise SystemExit(plano + ' sin imagen: ' + json.dumps(r)[:600])
url = imgs[0]['image_url']['url']
ext = 'jpg' if 'jpeg' in url[:30] else 'png'
sal = os.path.join(RAIZ, 'docs/video/pruebas', f"{plano}_{'ultimo' if desde else 'fotograma'}_{suf}.{ext}")
open(sal, 'wb').write(base64.b64decode(url.split(',', 1)[1]))
print('guardado', os.path.relpath(sal, RAIZ), '| coste', (r.get('usage') or {}).get('cost'))
