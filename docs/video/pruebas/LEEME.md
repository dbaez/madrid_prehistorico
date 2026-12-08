# Pruebas de vídeo

## 03_mastodontes · v1 (7 dic 2026)

Dos pasos, vía OpenRouter (clave en `.env`, variable `OPEN_ROUTER_KEY`):

1. `03_mastodontes_fotograma_v1.png` — render `docs/video/planos/03_mastodontes.png` + paleoarte `gomphotherium.jpeg`
   → foto realista con `google/gemini-3-pro-image` (16:9, 1K). Coste: 0,14 $.
2. `03_mastodontes_video_v1.mp4` — esa foto como primer fotograma en `bytedance/seedance-2.0`,
   854×480 pedido (entrega 864×496), 5 s, 24 fps, con audio. Coste: 0,35 $.

Total: 0,50 $. Prompts en `tools/seedance/prompts.py`; envío y respuesta en `03_mastodontes_video_v1.json`.
`03_mastodontes_video_v1_fotogramas.jpg`: seis fotogramas del vídeo para revisar de un vistazo.

Qué sale bien: encuadre y poses del render, luz, barro, agua, peso de los animales.
Qué falla: en la foto las cuatro defensas se ven en los dos animales; en el vídeo, al moverse, derivan hacia elefante
actual (trompa larga, mandíbula corta) y las defensas inferiores se pierden o se confunden a ratos.
El audio no está revisado.

## 03_mastodontes · v2 (7 dic 2026) — primer y último fotograma

- Primer fotograma: `03_mastodontes_fotograma_v1.png` (el de v1).
- Último fotograma: `03_mastodontes_ultimo_v2.png` — edición del primero con el modelo de imagen ("la misma foto cinco
  segundos después"): mismos animales y sitio, solo cambian cabeza y trompa. La pose final está descrita en texto, no sale
  de la escena 3D. `ultimo_v1` se descartó: agrandaba al animal cercano.
- Vídeo: `03_mastodontes_video_v2.mp4`, Seedance 2.0, 5 s, semilla 14, prompt `video_fl` (cámara fija, animales de perfil
  y sin desplazarse, guion por segundos, anatomía constante).

Coste: 0,14 + 0,14 (dos últimos fotogramas) + 0,35 (vídeo) = 0,64 $. Acumulado: 1,13 $.

Mejora frente a v1: los animales no giran ni caminan y el cercano mantiene defensas superiores y mandíbula con defensas
inferiores todo el clip. Sigue fallando: el lejano, con la trompa en el agua, solo enseña las superiores a mitad de clip
(las inferiores vuelven al final); las trompas siguen siendo largas, porque ya lo son en el primer fotograma.

## Vídeo completo · v1 (7 dic 2026)

`madrid_14ma_prueba_v1.mp4` — montaje de los planos con `tools/seedance/montar.sh` (864×496, 24 fps, con audio).

| Plano | Primer fotograma | Último fotograma | Vídeo | Notas |
|---|---|---|---|---|
| 1 Transición (8 s) | `01_transicion_fotograma_v1` (render de hoy) | `01_transicion_ultimo_v1` (render 14 Ma + foto de hoy) | `01_transicion_video_v1` | El chorro de la fuente aguanta hasta casi el final |
| 2 Charca | `02_charca_general_fotograma_v1` | `02_charca_general_ultimo_v1` | `02_charca_general_video_v1` | Tardó más de una hora en Seedance. Estable; ondas en los rinocerontes y aves en vuelo |
| 3 Mastodontes | `03_mastodontes_fotograma_v1` | `03_mastodontes_ultimo_v2` | `03_mastodontes_video_v2` | Ver arriba |
| 4 Rinoceronte | `04_rinoceronte_fotograma_v1` | `04_rinoceronte_ultimo_v2` | `04_rinoceronte_video_v1` | `ultimo_v1` descartado: cambiaba el color de la piel |
| 5 Caballos | `05_caballos_fotograma_v1` | `05_caballos_ultimo_v1` | `05_caballos_video_v1` | Los tres dedos no se distinguen a 480p |
| 6 Perro-oso | `06_perro_oso_fotograma_v2` | `06_perro_oso_ultimo_v2` | `06_perro_oso_video_v1` | `fotograma_v1` descartado: parecía un felino |

Todos con Seedance 2.0, 854×480, semilla 14, primer y último fotograma. En rinoceronte y perro-oso el último fotograma
sale solo del primero, sin paleoarte. `revision/` tiene hojas de fotogramas de cada vídeo y de los pares.

Coste de esta tanda: 12 imágenes (1,69 $) + 5 vídeos (1,98 $, contando el plano 2) = 3,67 $. Acumulado: 4,80 $ de 7 $.

El montaje ya incluye los seis planos (33 s).

## Repetir

    python3 tools/seedance/fotograma.py 03_mastodontes v2
    python3 tools/seedance/video.py enviar 03_mastodontes docs/video/pruebas/03_mastodontes_fotograma_v2.png v2 5
    python3 tools/seedance/video.py esperar 03_mastodontes v2     # repetir hasta "completed"

Con último fotograma:

    python3 tools/seedance/fotograma.py 03_mastodontes v3 docs/video/pruebas/03_mastodontes_fotograma_v1.png
    python3 tools/seedance/video.py enviar 03_mastodontes docs/video/pruebas/03_mastodontes_fotograma_v1.png v3 5 docs/video/pruebas/03_mastodontes_ultimo_v3.png 14

Cada sufijo solo se envía una vez (no se paga dos veces por error). Para otro plano, añadirlo a `prompts.py`.

## Vuelo · tramo C (bajo el mastodonte) · v1 (7 dic 2026) — vídeo de referencia

- Referencias: el clip 3D del tramo (`vuelo/C_mastodonte_referencia.mp4`, servido desde una URL pública de GitHub: la API solo
  admite vídeo por HTTPS), la foto realista `03_mastodontes_fotograma_v1.png` y el paleoarte del *Gomphotherium*.
- `vuelo_C_mastodonte_video_v1.mp4`: Seedance 2.0, 854×480, 6 s. Prompt `VUELO['C_mastodonte']` en `tools/seedance/prompts.py`;
  envío con `tools/seedance/video_ref.py`. Coste: 0,52 $ (cobra también los segundos del vídeo de entrada).
- `revision/vuelo_C_v1_comparacion.jpg`: arriba la referencia 3D, abajo el resultado, un fotograma por segundo.

Resultado: no funde las referencias. Los tres primeros segundos son la foto realista animada (los dos mastodontes de perfil,
con un acercamiento que no es el nuestro) y los tres últimos son el clip 3D casi tal cual, con su aspecto low-poly.
Ni sigue nuestra cámara al principio ni cambia el aspecto al final.

## Vuelo · tramo C · v2 (7 dic 2026) — primer fotograma fijado + vídeo de referencia

- `vuelo_C_mastodonte_primero_v1.png`: el primer fotograma del tramo 3D (`docs/video/vuelo/uniones/C_inicio.jpg`) convertido a foto
  con `tools/seedance/fotograma_vuelo.py` (aspecto tomado de la foto de los mastodontes y del paleoarte). Coste: 0,14 $.
- `vuelo_C_mastodonte_primer_video_v1.mp4`: esa foto como primer fotograma y el clip 3D como única referencia de vídeo.
  Prompt `VUELO['C_mastodonte_primer']`. Coste: 0,42 $. La API acepta combinar las dos cosas.
- `revision/vuelo_C_primer_v1_comparacion.jpg`: arriba la referencia 3D, abajo el resultado.

Resultado: funciona. Sigue nuestra cámara (llega por detrás, pasa entre las patas y bajo el vientre, sale sobre el agua) y mantiene
el aspecto del primer fotograma hasta el final. Pegas: el entorno sigue pareciendo de ordenador porque el primer fotograma no quedó
del todo realista (árboles y suelo conservan el low-poly); bajo el animal se ven dos defensas y la trompa, no cuatro.
La variante de "transformar el vídeo" (`VUELO['C_mastodonte_transforma']`) no se ha lanzado.

## Vuelo · tramo C · v3 (7 dic 2026) — foto inicial rehecha

- La foto v1 heredó el low-poly (árboles de discos, suelo de hexágonos). Prompt nuevo (`VUELO_FOTO['C_mastodonte']` con `SIN_3D`): del
  render solo se toma la composición; suelo, árboles, juncos, agua y cielo se describen como reales. Dos intentos, 0,14 $ cada uno:
  - `vuelo_C_mastodonte_primero_v2a.png`: con el fotograma 3D nítido. Realista, pero cambia el encuadre (animal más grande, charca distinta).
  - `vuelo_C_mastodonte_primero_v2b.png`: con el fotograma 3D desenfocado (`vuelo/C_inicio_suave.jpg`, gblur 2.2). Realista y con la
    composición del 3D. **Elegida.** El desenfoque impide que copie la textura y conserva la composición.
- `vuelo_C_mastodonte_primer_video_v2.mp4`: v2b como primer fotograma + clip 3D de referencia. 0,42 $.
- `revision/vuelo_C_primer_v2_comparacion.jpg`: arriba el 3D, abajo el resultado. `vuelo_C_ultimo_v2.png`: su último fotograma.

Resultado: paisaje y animal realistas de principio a fin y recorrido nuestro (por detrás, entre las patas, bajo el vientre, sale al agua).
Pegas: va algo retrasado respecto a la referencia (pasa bajo el animal en el segundo 4, no en el 2,5), al final queda agua abierta sin el
segundo mastodonte en cuadro, y bajo el animal se ven dos defensas y la trompa, no cuatro.

## Vuelo completo · v1 (7 dic 2026) — `madrid_14ma_vuelo_v1.mp4` (50 s, 864×496, con audio)

Receta por tramo: primer fotograma realista + clip 3D del tramo como referencia de movimiento (`tools/seedance/video_ref.py`,
prompts `VUELO[...]`). Los clips 3D se sirven desde `github.com/dbaez/madrid_prehistorico` (commit `9fa6445`). Cada tramo arranca
en el último fotograma del anterior (`tools/seedance/ultimo.sh`), así el vuelo no tiene cortes.

| Tramo | Clip | Primer fotograma | Coste |
|---|---|---|---|
| A viaje atrás (8 s) | `01_transicion_video_v1.mp4` (el de la primera tanda: lago redondo con chorro) | — | ya pagado |
| B descenso (10 s) | `vuelo_B_descenso_video_v1.mp4` | último de A (`vuelo_A_ultimo_v1.png`); **último fijado** = foto inicial de C | 0,71 $ |
| C mastodonte (6 s) | `vuelo_C_mastodonte_primer_video_v2.mp4` | `vuelo_C_mastodonte_primero_v2b.png` | 0,42 $ |
| D rinocerontes (7 s) | `vuelo_D_rinocerontes_video_v1.mp4` | último de C | 0,50 $ |
| E caballos (7 s) | `vuelo_E_caballos_video_v2.mp4` | último de D | 0,50 $ |
| F persecución (7 s) | `vuelo_F_persecucion_video_v1.mp4` | último de E | 0,50 $ |
| G subida (5 s) | `vuelo_G_subida_video_v1.mp4` | último de F | 0,35 $ |

Montaje: `tools/seedance/montar_vuelo.sh` (quita el fotograma repetido de cada unión, fundidos cortos de audio, fundido a negro de 2 s).
Revisión: `revision/vuelo_{B,D,E,F,G}_*_comparacion.jpg` (arriba el 3D, abajo el resultado; hecho con `tools/seedance/comparar.py`,
que necesita los fotogramas del vuelo de `tools/vuelo.py`) y `revision/vuelo_completo_v1_hoja.jpg` (un fotograma cada 2 s).

Hallazgos:
- La API admite a la vez primer fotograma, último fotograma y vídeo de referencia (tramo B).
- E v1 falló con "the output audio may be related to copyright restrictions"; no se cobró. Con el texto de audio más simple, v2 salió.
  `SIN_AUDIO=1` en `video_ref.py` lo genera sin audio si vuelve a pasar.
- El encadenado aguanta cinco tramos sin degradarse a la vista.

Pegas (revisado en fotogramas, no en movimiento ni con sonido):
- B: baja a la charca redonda de la transición y, para llegar a la foto de C, hace aparecer una segunda charca detrás.
- C: bajo el animal se ven dos defensas, no cuatro; los animales parecen elefantes actuales.
- D: los rinocerontes salen con cuernos (el *Prosantorhinus* no tiene).
- D–E: el matorral de la emboscada se convierte en un muro de arbustos; los caballos se ven de lado, no desde atrás.
- F: el perro-oso es prácticamente un oso pardo (se le ve cola larga en un momento); huye una manada, no tres caballos.
- G: al subir aparecen varias charcas pequeñas en vez de una.

## Vuelo v2 · fotos clave (7 dic 2026) — pendiente de validar, sin vídeo todavía

Motivo: en el vuelo v1 los animales salieron actuales (elefante, oso pardo, rinoceronte con cuerno) porque Seedance los inventaba:
en los primeros fotogramas estaban diminutos o no estaban. Ahora cada corte tiene una foto validada con el animal en primer plano,
y cada tramo se generará con primer fotograma + último fotograma + clip 3D. Cortes nuevos (s): 0–8, 8–18, 18–24, 24–28, 28–35, 35–40, 40–45, 45–50.
Clips 3D de los cortes nuevos: `docs/video/vuelo/cortes_v2/ref_*.mp4` (hay que subirlos al repositorio público).

| Corte | Foto elegida | Cómo salió |
|---|---|---|
| 0 s Madrid hoy | `vuelo_clave_K00_madrid_v1.png` | a la primera: lago con su contorno real, sin chorro |
| 8 s Mioceno aéreo | `vuelo_clave_K08_mioceno_v1.png` | edición de la anterior: misma cámara y misma sierra, para que la transición no salte |
| 18 s llegada | `vuelo_C_mastodonte_primero_v2b.png` | la del vuelo v1 |
| 24 s mastodonte | `vuelo_clave_K24_mastodonte_v4.png` | cuarto intento. v1–v3 (3D desenfocado, copia de la foto aprobada, retoque de cabeza) daban elefante actual; con el fotograma 3D **nítido** salen cuatro defensas y la composición exacta. La cabeza sigue siendo de elefante |
| 28 s rinoceronte | `vuelo_clave_K28_rinoceronte_c_v2.png` | v1 con cuerno; v2 (imagen 1 = foto aprobada) sin cuerno |
| 35 s caballos | `vuelo_clave_K35_caballos_c_v2.png` | v1 heredó el aspecto 3D; v2 realista |
| 40 s perro-oso | `vuelo_clave_K40_perro_oso_suelo_v3.png` | animal bien a la primera; v2 y v3 arreglan matorral, árboles y suelo |
| 45 s | `vuelo_F_ultimo_v1.png` | último fotograma de la persecución v1 (así vale la subida ya generada) |

Lecciones: el desenfoque del fotograma 3D sirve para paisaje, pero borra la anatomía de nuestro modelo: para un animal en primer plano
va mejor el fotograma nítido. Poner la foto ya aprobada como imagen 1 ("mismo animal, otra composición") funciona con rinoceronte y
caballos. Retocar una sola cosa sobre la foto anterior (suelo, matorral) funciona bien. Coste: 13 fotos, 1,85 $.
Hoja: `revision/vuelo_v2_fotos_clave.jpg`.

## Vuelo completo · v2 (7 dic 2026) — `madrid_14ma_vuelo_v2.mp4` (50 s, 864×496, con audio)

Cada tramo: primer fotograma + último fotograma (fotos clave de la tabla anterior) + clip 3D. Prompts `VUELO['A2_viaje'…'G2_persecucion']`.

| Tramo (s) | Clip | Referencia 3D | Coste |
|---|---|---|---|
| 0–8 viaje atrás | `vuelo_A2_viaje_video_v1.mp4` | ninguna (cámara fija; `video_ref.py … -`) | 0,57 $ |
| 8–18 descenso | `vuelo_B2_descenso_video_v1.mp4` | `tramo_B_descenso.mp4` | 0,71 $ |
| 18–24 mastodonte | `vuelo_C2_mastodonte_video_v1.mp4` | `C_mastodonte_referencia.mp4` | 0,42 $ |
| 24–28 rinoceronte | `vuelo_D2_rinoceronte_video_v1.mp4` | `cortes_v2/ref_24_28.mp4` | 0,28 $ |
| 28–35 caballos | `vuelo_E2_caballos_video_v1.mp4` | `cortes_v2/ref_28_35.mp4` | 0,50 $ |
| 35–40 salida del perro-oso | `vuelo_F2_salida_video_v1.mp4` | `cortes_v2/ref_35_40.mp4` | 0,35 $ |
| 40–45 persecución | `vuelo_G2_persecucion_video_v1.mp4` | `cortes_v2/ref_40_45.mp4` | 0,35 $ |
| 45–50 subida | `vuelo_G_subida_video_v1.mp4` (el del v1) | — | ya pagado |

Clips 3D en `github.com/dbaez/madrid_prehistorico` (commits `9fa6445` y `839105e`). Revisión: `revision/vuelo2_*_comparacion.jpg` y
`revision/vuelo_completo_v2_hoja.jpg`. Revisado en fotogramas, no en movimiento ni con sonido.

Resultado:
- Transición: el cambio barre el paisaje desde el horizonte hacia la cámara, con nubes rápidas; la sierra no se mueve. Sin salto.
- Perro-oso: correcto en los tres tramos (hocico de perro, cola larga). Rinoceronte: sin cuerno en la foto clave; en los fotogramas
  intermedios del tramo 28–35 uno de los dos parece llevar un cuerno pequeño. Caballos: bien.
- Mastodonte: cuatro defensas solo en el fotograma clave (24 s). En el resto es un elefante actual de dos defensas.
- **Fallo principal: descenso (8–18 s).** Entre los segundos 13,5 y 17,5 Seedance mete un elefante actual que cruza en primer plano.
  Prompt corregido ya escrito (`VUELO['B2_descenso_b']`: plano de paisaje, ningún animal cerca). No se pudo lanzar: la clave llegó a su
  límite ("Key limit exceeded (total limit) … of $18.00"). Para repetirlo:
  `python3 tools/seedance/video_ref.py B2_descenso_b v2 10 <URL tramo_B_descenso.mp4> --primer docs/video/pruebas/vuelo_clave_K08_mioceno_v1.png --ultimo docs/video/pruebas/vuelo_C_mastodonte_primero_v2b.png`
- OpenRouter reserva saldo por cada tramo en curso: con seis a la vez rechazó el séptimo ("in_flight_budget_exhausted"); se reenvió al terminar los otros.

## Montaje v3 (7 dic 2026) — `madrid_14ma_montaje_v3.mp4` (34 s) · coste 0

Pieza con cortes hecha solo con material ya generado (`tools/seedance/montar_v3.sh`, que lleva la lista de recortes). Idea: el vuelo
de un tirón es lo que provoca casi todos los fallos de Seedance; con cortes, cada animal entra ya correcto en su primer fotograma.

Lo que el v2 enseñó (visto por Diego en movimiento y confirmado fotograma a fotograma):
- Descenso: entre dos fotos lejanas (10 s) Seedance rellena: segunda charca y un elefante actual en primer plano.
- Perro-oso: sale del matorral como oso (el animal aparece a mitad de clip y lo inventa), se transforma al acercarse a la foto final
  obligada, y en la unión con el tramo siguiente se queda parado: cada clip arranca desde reposo (el movimiento cae a la cuarta parte).
- Regla: último fotograma fijado solo en planos lentos. En acción, un solo clip que empiece con el animal ya correcto y sin uniones.

Orden del v3: viaje atrás (A2 entero) → descenso hasta antes de la segunda charca (B2, 3,8 s) → corte → por detrás y entre las patas
del mastodonte, antes de ver las defensas (C2, 2 s) → mastodontes de perfil con cuatro defensas (plano fijo de la primera tanda,
`03_mastodontes_video_v2.mp4`) → llegada al rinoceronte y paso a su lado (D2 + E2) → caballos inquietos y huida (E2 + F2 hasta
antes de que asome el perro-oso) → corte → perro-oso ya lanzado, cámara a su lado y por detrás (G2 sin el primer medio segundo) →
subida hasta antes de las charcas redondas (G v1) → fundido a negro.
Fuera: la salida del perro-oso del matorral, el paso bajo la cabeza del mastodonte y la llegada a la orilla en plano continuo.
