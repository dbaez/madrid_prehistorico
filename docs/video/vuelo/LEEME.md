# Vuelo de dron grabado en la escena 3D (versión 3)

Referencia de cámara, de posiciones y de acción para Seedance. El aspecto final no es este: lo ponen las fotos
realistas de `docs/video/pruebas/`. Storyboard en `docs/video/storyboard/index.html`.

Un solo plano de 50 s, 854×480, 24 fps:

| Tramo | Clip | Segundos | Qué pasa |
|---|---|---|---|
| A | `tramo_A_viaje_atras.mp4` | 0–8 | Vista aérea fija: Madrid se disuelve y queda la sabana de hace 14 Ma. Para la primera prueba vale el clip ya generado en Seedance (`docs/video/pruebas/01_transicion_video_v1.mp4`) |
| B | `tramo_B_descenso.mp4` | 8–18 | Baja en un arco amplio hasta alinearse por detrás del mastodonte que bebe |
| C | `tramo_C_mastodonte.mp4` | 18–24 | Pasa entre sus patas y bajo el vientre, y sale junto a la cabeza |
| D | `tramo_D_rinocerontes.mp4` | 24–31 | Cruza la charca a ras de agua, junto a los rinocerontes |
| E | `tramo_E_caballos.mp4` | 31–38 | Los caballos, inquietos, miran al matorral; el perro-oso sale (35,5 s) y ellos huyen (36,1 s) |
| F | `tramo_F_persecucion.mp4` | 38–45 | El perro-oso adelanta a la cámara y sigue tras los caballos |
| G | `tramo_G_subida.mp4` | 45–50 | El dron se eleva y se queda atrás; los caballos escapan y el perro-oso se rinde |

El fundido a negro del final va en el montaje, no en los clips.

- `vuelo_3d.mp4` — el vuelo entero.
- `uniones/` — primer y último fotograma de cada tramo. El final de uno es el inicio del siguiente.
- `lago_traza_osm.jpg` — el contorno del lago trazado sobre el mapa (© colaboradores de OpenStreetMap, ODbL).

Todo sale de `src/main.js`, bloque `FLIGHT`: puntos de paso (segundo, cámara, punto al que mira), la acción de los
animales (`T_ALERT`, `T_RUN`, `T_BOLT`) y el suavizado de la cámara (`SP` para la posición, `SD` para la dirección de la
mirada; subir `SD` da giros más lentos). El matorral de la emboscada está en la escena de forma permanente
(`ambushXZ`). Para verlo en el navegador, en bucle: `index.html?vuelo&clean=1`.

Limitaciones de la escena 3D: los animales que corren usan el paso de andar acelerado (los pies patinan). La emboscada,
la carrera y la huida son licencia narrativa.

Para volver a grabarlo (Chrome sin pantalla, fotograma a fotograma; unos 12 minutos):

    python3 tools/vuelo.py <ruta a index.html> <carpeta de salida> tramo 0 50
    ffmpeg -framerate 24 -i <carpeta>/f_%05d.jpg -c:v libx264 -crf 23 -pix_fmt yuv420p vuelo_3d.mp4

Nada de esto se ha enviado a Seedance. Versiones anteriores en `_to_delete/vuelo_v1/` y `_to_delete/vuelo_v2/`.
