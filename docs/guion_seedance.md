# Guion para Seedance — 30 s

Fuente: paradas (`src/paradas.js`) y `docs/ficha_paleoambiental.md`. Modelo previsto: Seedance 2.5, una sola generación de 30 s, 16:9, con sonido. Borradores en 480p y versión final en 1080p.

## Idea

Un solo movimiento, como en el diorama: el lago de hoy se convierte en la charca de hace 14 millones de años, y la cámara va recorriendo la fauna que se concentra en el agua durante la sequía. El agua une las dos épocas.

## Planos

| # | Tiempo | Qué se ve | Parada |
|---|---|---|---|
| 1 | 0–5 s | Vista aérea de la Casa de Campo al atardecer: el lago con su fuente, el encinar, Madrid al fondo y la sierra nevada. La cámara baja hacia el lago. | — |
| 2 | 5–8 s | Encadenado sobre el agua: primer plano de la superficie del lago, la cámara sube y ya es la charca del Mioceno. | El suelo que pisas |
| 3 | 8–13 s | Plano general bajo: barro cuarteado, llanura ocre sin valles, árboles solo junto al agua, la sierra al norte, calima y aves. | Diez meses sin lluvia / Árboles solo junto al agua |
| 4 | 13–19 s | Grupo de Gomphotherium bebiendo en la orilla. Primer plano de la cabeza con sus cuatro defensas. | Mastodontes |
| 5 | 19–25 s | Panorámica por la orilla: Anchitherium bebiendo y Prosantorhinus medio metido en el agua. | Caballos / Rinocerontes |
| 6 | 25–30 s | Amphicyon entre los árboles, observando. Los caballos levantan la cabeza. La cámara se aleja hasta un plano general. | El perro-oso |

Los rótulos y los créditos van en edición, no en el prompt: el modelo escribe mal.

## Referencias que necesita cada plano

| Plano | Referencia | Para qué |
|---|---|---|
| 1 | Una foto real aérea del lago de la Casa de Campo (propia o con licencia) y `limpia_hoy.png` | El encuadre. El render solo sirve para la disposición, no para el aspecto |
| 3 | `limpia_charca.png` y `objetivo_visual.png` | La composición y la luz. `objetivo_visual` tiene la fauna mal: usar solo para el ambiente |
| 4 | Una reconstrucción de *Gomphotherium angustidens* de perfil, con las cuatro defensas visibles, y `referencias/seedance/render_gomphotherium.png` | Es el animal que el modelo más va a confundir con un elefante |
| 5 | Una reconstrucción de *Anchitherium* (con los tres dedos visibles), la de *Prosantorhinus* de Ansón y Hernández Fernández (2013) y los renders `render_anchitherium.png` y `render_prosantorhinus.png` | Proporciones |
| 6 | Una reconstrucción de *Amphicyon* y `render_amphicyon.png` | Que no salga ni lobo ni oso pardo |

Los renders de `referencias/seedance/` son recortes de `fauna_retratos.png` sin la interfaz. Para las escenas, usar las capturas `limpia_*.png` de la misma carpeta (16:9, sin interfaz), no `entorno_*`, que llevan rótulos. Se regeneran con `tools/captura_limpia.py`.

Las reconstrucciones publicadas tienen autor. Para pruebas internas basta con usarlas como referencia, pero si el vídeo se va a enseñar en público, conviene pedir permiso o usar las capturas del propio proyecto.

## Prompt (en inglés, que es como mejor responde)

```
Photorealistic nature documentary, 30 seconds, one continuous camera move, 16:9, golden-hour light, natural colours, shot on a cinema camera.

Shot 1 (0-5s): Aerial view at sunset over Casa de Campo park in Madrid, Spain. A round lake with a fountain in the centre, surrounded by holm oak woodland. Madrid's skyline in the distance with the Royal Palace and the Almudena cathedral; snow-capped Guadarrama mountains on the horizon. The camera slowly descends towards the lake. Use image 1 for layout.

Shot 2 (5-8s): The camera reaches the water surface; close-up of ripples. The camera tilts up: the same water is now a shallow seasonal waterhole 14 million years ago. The city, the oaks and the lake shore are gone.

Shot 3 (8-13s): Low wide shot of the waterhole in the dry season. Deeply cracked mud banks, a flat ochre alluvial plain with sand and clay, no valleys. A few flat-topped trees grow only beside the water; elsewhere sparse low scrub and bare ground. A low mountain range on the far horizon. Heat haze, small wading birds, dragonflies. Use image 2 for composition and light.

Shot 4 (13-19s): A family of three Gomphotherium angustidens drinking at the edge. Not modern elephants: lower and longer body, low elongated skull, very long lower jaw ending in two short straight tusks side by side, plus two upper tusks curving down and outward — four tusks in total. Trunk resting on the long lower jaw, small ears, wrinkled grey-brown skin. Close-up of the head as one lifts its trunk. Use image 3 for anatomy.

Shot 5 (19-25s): The camera pans along the shore. A small herd of Anchitherium, three-toed horses the size of a large dog, slender legs, short mane, brown coat with a dark dorsal stripe, drinking. Further along, a stocky short-legged rhinoceros, Prosantorhinus, half submerged in the water, with only a tiny horn on the tip of its snout. Use images 4 and 5 for anatomy.

Shot 6 (25-30s): Among the trees in the background, a large robust carnivore, Amphicyon, lion-sized, bear-like body with a long tail and broad paws, watches the herd. The horses raise their heads. The camera pulls back to a wide shot of the whole waterhole as the sun sets. Use image 6 for anatomy.

Sound: wind over dry ground, insects, water lapping, distant bird calls, animal footsteps in mud. No music, no voice-over.

Avoid: modern African or Asian elephants, elephants with only two tusks, single-hoofed modern horses or donkeys, rhinos with large horns, deer with large antlers, green grassland, pine or oak trees in the Miocene shots, palm trees, people, vehicles, text, logos, watermarks.
```

## Si la generación única falla

Lo más probable es que el plano 2 salga mal o que los animales se parezcan a los actuales. En ese caso conviene generar cada plano por separado, con su referencia como primer fotograma, y montarlos después. El coste es similar, porque se paga por segundo, y cada plano se puede repetir sin rehacer los demás.

## Lo que un experto atacaría

El realismo hace que las licencias parezcan datos. En el diorama low-poly nadie piensa que el color del mastodonte es real. En un vídeo hiperrealista, todos lo pensarán. Las licencias que hereda el vídeo son las de la ficha: color, piel, orejas y trompa; la forma de los árboles; que el rinoceronte viva en el agua; que el perro-oso aceche a la manada; y que la charca esté donde hoy está el lago. Una línea al final del vídeo ("reconstrucción: color, vegetación y comportamiento son hipótesis") cubre casi todo. Antes de enseñarlo fuera, convendría que lo viera el equipo de Somosaguas.

## Coste estimado

Unos 4 $ por intento de 30 s en 480p y unos 22 $ en 1080p (precios de Sogni). Con 8–15 borradores y 2–3 finales salen unos 60–130 $.
