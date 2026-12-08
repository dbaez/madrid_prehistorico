# Vídeo a partir de referencias: clip de la escena 3D (cámara, posiciones, acción) + imágenes (aspecto).
# Uso: python3 tools/seedance/video_ref.py <clave del prompt en VUELO> <sufijo> <segundos> <URL https del clip> [--primer <imagen>] [--ultimo <imagen>] [imagen ...]
#      --primer fija esa imagen como primer fotograma y --ultimo como último; las demás imágenes van como referencias de aspecto.
#      después: python3 tools/seedance/video.py esperar vuelo_<clave> <sufijo>
import json, os, sys
from comun import RAIZ, llamar, data_url
from prompts import VUELO

MODELO = 'bytedance/seedance-2.0'
clave, suf, seg, clip, resto = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4], sys.argv[5:]
primer = None
if '--primer' in resto: i = resto.index('--primer'); primer = resto[i + 1]; resto = resto[:i] + resto[i + 2:]
ultimo = None
if '--ultimo' in resto: i = resto.index('--ultimo'); ultimo = resto[i + 1]; resto = resto[:i] + resto[i + 2:]
PR = os.path.join(RAIZ, 'docs/video/pruebas')
trabajo = os.path.join(PR, f'vuelo_{clave}_video_{suf}.json')
if os.path.exists(trabajo): raise SystemExit('Ya hay un envío con ese sufijo: ' + trabajo)   # no pagar dos veces
if clip != '-' and not clip.startswith('https://'): raise SystemExit('El clip de referencia tiene que ser una URL https pública: la API no admite el vídeo incrustado')
refs = ([] if clip == '-' else [{'type': 'video_url', 'video_url': {'url': clip}}]) + [{'type': 'image_url', 'image_url': {'url': data_url(os.path.join(RAIZ, i))}} for i in resto]
cuerpo = {'model': MODELO, 'prompt': VUELO[clave], 'size': '854x480', 'duration': seg, 'generate_audio': not os.environ.get('SIN_AUDIO')}
if refs: cuerpo['input_references'] = refs
if primer: cuerpo['frame_images'] = [{'type': 'image_url', 'frame_type': 'first_frame', 'image_url': {'url': data_url(os.path.join(RAIZ, primer))}}]
if ultimo: cuerpo.setdefault('frame_images', []).append({'type': 'image_url', 'frame_type': 'last_frame', 'image_url': {'url': data_url(os.path.join(RAIZ, ultimo))}})
r = llamar('/videos', cuerpo)
json.dump({'envio': r, 'modelo': MODELO, 'size': '854x480', 'duration': seg, 'clip': clip, 'primer_fotograma': primer, 'ultimo_fotograma': ultimo, 'imagenes': resto, 'prompt': cuerpo['prompt']},
          open(trabajo, 'w'), indent=1, ensure_ascii=False)
print('enviado', r.get('id'), r.get('status'))
