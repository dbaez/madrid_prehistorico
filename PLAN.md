# Madrid prehistórico 3D — plan

Diorama animado en three.js de la Casa de Campo hace 14 millones de años (Mioceno medio), para tours científicos.

## Decisiones tomadas
- Uso: divulgación en tours científicos, in situ.
- Estilo: low-poly; más adelante se rehacen con detalle los modelos más interesantes.
- Alcance: diorama animado, no simulación.
- Fundido presente ↔ Mioceno sobre el relieve actual de la Casa de Campo.
- Fecha de la escena: ~14 Ma, la de Somosaguas.
- Destino: iPad, también sin conexión. Primero solo web; el empaquetado offline (PWA) va al final.

## Qué debe contar el tour (una parada por idea)
1. El suelo que pisas es de entonces: abanicos aluviales, sin valle del Manzanares.
2. Madrid tropical y casi desértico: hasta diez meses de sequía (botón estación seca / húmeda).
3. Animales sin equivalente actual, con silueta humana para dar escala.
4. Quién ocupaba cada papel ecológico, comparado con la fauna actual del parque.
5. Otra flora: matorral disperso y árboles solo junto al agua (el punto con menos evidencia).
6. Cómo lo sabemos: cada ficha separa evidencia y licencia artística.

Formato de parada: marcador en la vista general, la cámara baja a ras de suelo y se abre una ficha
con tres bloques (qué es / hoy en su lugar / cómo lo sabemos). Contenido en src/paradas.js.

## Fases
1. Ficha paleoambiental con fuentes (docs/ficha_paleoambiental.md). Borrador; faltan vegetación y validar tamaños.
2. Esqueleto web: three.js empaquetado con esbuild en dist/app.js. HECHO.
3. Escena única alrededor de la charca con siete paradas y recorrido. HECHO en low-poly.
4. Entorno visual. HECHO (6-12-2026): cielo con degradado y nubes, sombras, agua con profundidad y orilla,
   barro cuarteado, vegetación variada con viento, sierra, aves, y un Madrid actual reconocible
   (lago, Manzanares, Palacio Real, Almudena, Plaza de España, Faro de Moncloa, Cuatro Torres, teleférico).
   Al cargar: vista aérea de hoy y, en un solo movimiento, viaje a hace 14 Ma bajando a la charca.
5. Fauna realista. HECHO (6-12-2026): los cuatro animales se modelan como piel continua por secciones, con patas,
   cuello, mandíbula, trompa y cola articulados, paso real (secuencia lateral, cadencia según la velocidad),
   textura de piel o pelo, ojos, uñas, pezuñas de tres dedos y orejas. Todo en src/animals.js.
5a. Texturas. HECHO (6-12-2026), todas generadas por código en src/textures.js y src/animals.js: suelo de arena y grava con relieve,
   pradera, barro cuarteado, moteado de follaje y corteza, fachadas con ventanas, tejados de teja, piel gruesa con pliegues y pelo.
   La ciudad llega ahora hasta las Cuatro Torres y la figura humana de referencia es un maniquí detallado.
5a2. Agua de la charca. HECHO (6-12-2026): reflejo real de la escena (segunda pasada espejada, a ~60 % de resolución),
   oleaje de viento con rachas, ondas circulares donde los animales tocan el agua, transparencia según la profundidad,
   cáusticas en el fondo somero y color más turbio en sequía que tras las lluvias. Vida menuda añadida: dos tortugas,
   cinco limícolas y libélulas (src/animals.js y src/sky.js). El reflejo es lo primero que se apaga si el dispositivo no llega.
5b. Relieve real (MDT05 del IGN) en lugar del modelado a mano.
6. Validar los textos de src/paradas.js con una fuente experta (equipo de Somosaguas, UCM).
8. Empaquetado offline (PWA) y prueba en campo con el iPad.

## Dónde está cada cosa
- src/paradas.js: textos de las paradas, en el orden del recorrido.
- src/main.js: escena, colocación de la fauna y la vegetación, cámaras, viaje automático, interfaz.
- src/post.js: posproceso. La escena se pinta en un búfer con antialias y profundidad; encima, reverberación del calor solo sobre lo lejano (Mioceno, menos en estación húmeda y desde el aire) y salida de tono y color. Se desactiva solo si el dispositivo no llega.
- src/post.js (cont.): brillo suave en lo muy luminoso (sol, destellos del agua) y etalonaje final (contraste, saturación, sombras frías y luces cálidas, viñeta, grano fino). El brillo se quita en el primer paso de rebaja de calidad.
- src/atmos.js: sombras de nubes que derivan con el viento (solo quitan el sol directo) en terreno, vegetación y fauna, y borde de luz en la fauna.
- src/fx.js: sombra de contacto bajo cada animal, polvo al caminar y remolino de polvo lejano.
- src/audio.js: sonido ambiente generado en el momento, sin ficheros. Arranca con el primer toque (lo exigen los navegadores); botón 🔊 o tecla M.
- Narración: voz del sistema (speechSynthesis), casilla en la ficha. En el iPad necesita una voz española instalada.
- Cámara: si nadie toca la pantalla en 4 s, la vista gira muy despacio a un lado y a otro.
- src/sky.js, water.js, flora.js, textures.js: cielo, nubes, sierra y aves; agua; árboles, matorral y pasto; texturas del suelo.
- src/madrid.js: caserío, hitos, teleférico y fuente del lago del Madrid actual.
- src/animals.js: los cuatro animales (forma, medidas, colores y animación). _to_delete/ guarda los modelos antiguos, ya sin uso.
- src/terrain.js: relieve de hoy y del Mioceno, charca y niveles de agua.

## Restricciones desde el principio (para no rehacer al empaquetar)
- Ningún recurso cargado de internet: todo local al proyecto.
- Presupuesto de tablet: geometría instanciada, sin posprocesado. Si el dispositivo no llega a ~26 fps, la app baja sola la resolución y, en último caso, quita las sombras (añadir ?q=high a la dirección lo impide).
- Legible a pleno sol: contraste alto, texto grande.

## Cómo abrirlo y reconstruirlo
- Abrir: doble clic en index.html (no necesita servidor ni conexión).
- Tras editar src/: `npm install` una vez y `npm run build` (o `npm run watch`).

## Pendiente inmediato
- Relieve real: dejar en data/ el MDT05 del IGN (hoja 559, centrodedescargas.cnig.es) y sustituir hNow en src/terrain.js.
- Probar el prototipo en el iPad.
- Decidir si la tablet la lleva el guía o el visitante: fija la cantidad de texto de las fichas.
- Capturas de comprobación: tools/vis.py (vistas y paradas), tools/intro.py (viaje automático), tools/zoo.py (retratos de cada animal), tools/captura_limpia.py (fotogramas 16:9 sin interfaz, para referencias de vídeo); necesitan Playwright y Chrome.
- Modo captura (sin interfaz): `index.html?captura`, tecla H o toque con tres dedos. Teclas: 1–7 paradas, 0/Esc escena, R viaje, S estación.

## Vídeo realista (Seedance)

Planos sacados de la escena en `docs/video/planos/` (`planos.md`), pruebas y costes en `docs/video/pruebas/` (`LEEME.md`), scripts en `tools/seedance/`. Flujo: render + paleoarte → foto realista → vídeo.

Vuelo de dron: recorrido continuo por las manadas definido en `src/main.js` (bloque `FLIGHT`), grabado en `docs/video/vuelo/` y contado en `docs/video/storyboard/index.html`. Se ve en bucle con `index.html?vuelo&clean=1`. El vuelo (v3, 50 s) empieza con la vista aérea fija mientras se viaja 14 Ma atrás; baja en arco, pasa entre las patas del mastodonte que bebe, cruza la charca junto a los rinocerontes y llega a los caballos, ya inquietos; el perro-oso sale de un matorral a 35 m, los persigue, y el dron se eleva y se aleja (fundido a negro en el montaje). Cámara suavizada. El visitante lo verá desde el mirador junto al Palacio Real; el vídeo no lo señala. Pendiente: probar en Seedance el tramo C con el clip 3D como vídeo de referencia; para la primera prueba el tramo A es el clip de transición ya generado.

Madrid de hoy: sin chorro en el lago, contorno real del lago (trazado sobre OpenStreetMap, © colaboradores de OpenStreetMap, ODbL; `LAKE.poly` en `src/terrain.js`) y edificios a escala real (`HS = 1` en `src/madrid.js`). Las posiciones de los hitos siguen siendo aproximadas y el relieve va exagerado ×2. Si el contorno se muestra en público, hay que citar a OpenStreetMap.
