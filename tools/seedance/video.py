# Paso 2: fotograma realista -> vídeo con Seedance (image-to-video, primer fotograma).
# Uso: python3 tools/seedance/video.py enviar <plano> <fotograma> [sufijo] [segundos] [ultimo_fotograma] [semilla]
#      python3 tools/seedance/video.py esperar <plano> [sufijo]        (repetir hasta que termine)
import json, os, sys, time
from comun import RAIZ, llamar, data_url, saldo
from prompts import PLANOS

MODELO = 'bytedance/seedance-2.0'
accion, plano = sys.argv[1], sys.argv[2]
PR = os.path.join(RAIZ, 'docs/video/pruebas')

if accion == 'enviar':
    foto = sys.argv[3]; suf = sys.argv[4] if len(sys.argv) > 4 else 'v1'; seg = int(sys.argv[5]) if len(sys.argv) > 5 else 5
    ultimo = sys.argv[6] if len(sys.argv) > 6 else None; semilla = int(sys.argv[7]) if len(sys.argv) > 7 else None
    trabajo = os.path.join(PR, f'{plano}_video_{suf}.json')
    if os.path.exists(trabajo): raise SystemExit('Ya hay un envío con ese sufijo: ' + trabajo)   # no pagar dos veces
    cuerpo = {'model': MODELO, 'prompt': PLANOS[plano]['video_fl' if ultimo else 'video'], 'size': '854x480', 'duration': seg, 'generate_audio': True,
              'frame_images': [{'type': 'image_url', 'frame_type': 'first_frame',
                                'image_url': {'url': data_url(os.path.join(RAIZ, foto))}}]}
    if ultimo: cuerpo['frame_images'].append({'type': 'image_url', 'frame_type': 'last_frame', 'image_url': {'url': data_url(os.path.join(RAIZ, ultimo))}})
    if semilla is not None: cuerpo['seed'] = semilla
    r = llamar('/videos', cuerpo)
    json.dump({'envio': r, 'modelo': MODELO, 'size': '854x480', 'duration': seg, 'fotograma': foto, 'ultimo': ultimo, 'semilla': semilla,
               'prompt': cuerpo['prompt']}, open(trabajo, 'w'), indent=1, ensure_ascii=False)
    print('enviado', r.get('id'), r.get('status'))
else:
    suf = sys.argv[3] if len(sys.argv) > 3 else 'v1'
    trabajo = os.path.join(PR, f'{plano}_video_{suf}.json')
    t = json.load(open(trabajo)); jid = t['envio']['id']
    fin = time.time() + 150
    while True:
        r = llamar(f'/videos/{jid}')
        if r.get('status') not in ('pending', 'in_progress') or time.time() > fin: break
        time.sleep(10)
    print('estado', r.get('status'))
    if r.get('status') == 'completed':
        sal = os.path.join(PR, f'{plano}_video_{suf}.mp4')
        open(sal, 'wb').write(llamar(f'/videos/{jid}/content', binario=True))
        t['resultado'] = {k: v for k, v in r.items() if k != 'unsigned_urls'}
        json.dump(t, open(trabajo, 'w'), indent=1, ensure_ascii=False)
        print('guardado', os.path.relpath(sal, RAIZ), '| coste', (r.get('usage') or {}).get('cost'), '| saldo', saldo()[0])
    elif r.get('status') not in ('pending', 'in_progress'):
        print(json.dumps(r)[:600])
