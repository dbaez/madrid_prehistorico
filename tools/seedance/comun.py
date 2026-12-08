# Utilidades comunes: clave desde .env (nunca se imprime), llamadas a OpenRouter, imágenes como data URL.
import base64, json, mimetypes, os, urllib.request, urllib.error

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
API = 'https://openrouter.ai/api/v1'

def clave():
    for linea in open(os.path.join(RAIZ, '.env')):
        if linea.startswith('OPEN_ROUTER_KEY='):
            return linea.split('=', 1)[1].strip().strip('"\'')
    raise SystemExit('Falta OPEN_ROUTER_KEY en .env')

def llamar(ruta, cuerpo=None, binario=False, timeout=600):
    req = urllib.request.Request(ruta if ruta.startswith('http') else API + ruta,
        data=json.dumps(cuerpo).encode() if cuerpo is not None else None,
        headers={'Authorization': 'Bearer ' + clave(), 'Content-Type': 'application/json',
                 'X-Title': 'madrid_prehistorico_3d'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            datos = r.read()
    except urllib.error.HTTPError as e:
        raise SystemExit(f'HTTP {e.code}: {e.read().decode()[:800]}')
    return datos if binario else json.loads(datos)

def data_url(ruta):
    tipo = mimetypes.guess_type(ruta)[0] or 'image/png'
    return f'data:{tipo};base64,' + base64.b64encode(open(ruta, 'rb').read()).decode()

def saldo():
    d = llamar('/key')['data']
    return d.get('limit_remaining'), d.get('usage')
