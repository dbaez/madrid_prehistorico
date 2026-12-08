# Planos para la prueba en Seedance

Fotogramas sacados de la escena 3D con `index.html?q=high&clean=1` (sin interfaz ni figura humana), 1280×720.
Se regeneran con `tools/planos.py`.

Los renders fijan **encuadre, poses y anatomía**. El aspecto realista lo pone el paleoarte de
`docs/referencias/paleoarte/` y el prompt. No usar el render como primer fotograma tal cual: el vídeo
arrancaría con aspecto de render.

## Dos formas de probar (mismo plano, comparar)

- **A · Referencias** (un paso): modo *reference-to-video*. Imagen 1 = render, Imagen 2 = paleoarte.
- **B · Fotograma realista** (dos pasos): convertir el render en una foto realista con un modelo de imagen
  (render + paleoarte como referencias), validar la anatomía en la foto, y usar esa foto como primer fotograma
  en *image-to-video*. Más control: los fallos se ven antes de pagar vídeo.

## Planos

| Nº | Archivo | Qué es | Paleoarte | Duración |
|---|---|---|---|---|
| 1 | `01a_madrid_hoy.png` → `01b_mismo_lugar_14ma.png` | Transición hoy → 14 Ma, misma cámara (primer y último fotograma) | — | 8–10 s |
| 2 | `02_charca_general.png` | Plano general de la charca en estación seca | todos | 5 s |
| 3 | `03_mastodontes.png` | Dos *Gomphotherium* bebiendo | `gomphotherium.jpeg` | 5 s |
| 4 | `04_rinoceronte.png` | *Prosantorhinus* dentro del agua | `prosantorhinus.jpg` | 5 s |
| 5 | `05_caballos.png` | *Anchitherium* en la orilla | `anchitherium.jpeg` | 5 s |
| 6 | `06_perro_oso.png` | *Amphicyon* al acecho | `amphicyon.jpg` | 5 s |

Sin plano de tortuga por ahora: es demasiado pequeña en la escena para sacar un encuadre útil.
El plano 1 solo tiene sentido con la forma B (los dos extremos convertidos antes a foto realista).

## Prompts (forma A; en B se quita la primera línea y el render pasa a ser el primer fotograma)

Cabecera común:

> Photorealistic natural-history documentary footage, central Spain 14 million years ago (Middle Miocene), dry season.
> Use @Image1 only for composition, camera position and animal poses; ignore its low-poly look.
> Use @Image2 for the real appearance of the animal. Static camera, low warm sun, 35 mm lens. No humans, no text.

3 · Mastodontes
> Two Gomphotherium, extinct elephant relatives, drink at a shrinking muddy waterhole in an open dry savanna.
> Each animal has FOUR tusks: two upper tusks curving downward and two shorter straight tusks at the tip of a long lower jaw.
> Short trunk, small ears, wrinkled grey skin. One lowers its trunk into the water, the other shifts its weight; dust and ripples.
> Not modern elephants.

2 · Charca
> Wide shot of a shallow waterhole ringed by cracked mud and reeds, scattered flat-topped trees, low hills on the horizon.
> Small groups of Miocene mammals at the shore, wading birds, heat haze. Slow push-in.

4 · Rinoceronte
> A Prosantorhinus, a small hornless rhinoceros with a barrel body and very short legs, stands belly-deep in the waterhole.
> It moves slowly, water rippling around it, ears flicking.

5 · Caballos
> Two Anchitherium, small primitive horses with THREE toes on each foot, stand at the shore; one drinks, one watches.
> Slender legs, short mane. Not modern horses.

6 · Perro-oso
> An Amphicyon, a bear-dog: heavy bear-like body, wolf-like head, long thick tail. It stands still in dry grass watching
> something off-frame, then takes two slow steps.

1 · Transición (forma B, primer + último fotograma)
> Time-lapse dissolve from the first frame to the last frame with a locked aerial camera: the city and the park fade,
> the ground dries into an orange savanna, the lake shrinks to a small waterhole. No camera movement.

## Qué mirar al validar

- Mastodonte: cuatro defensas, trompa corta, mandíbula larga.
- Caballo: tres dedos, tamaño pequeño.
- Rinoceronte: sin cuerno, patas cortas.
- Perro-oso: cola larga, no un oso ni un lobo.
- Paisaje: sabana abierta y seca, sin hierba verde continua.

## Derechos

El paleoarte es de sus autores (la tortuga, de Mauricio Antón). Vale para pruebas internas; para enseñar el vídeo
en público hace falta permiso o sustituir las referencias.
