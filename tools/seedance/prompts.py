# Prompts por plano. 'fotograma': render + paleoarte -> foto realista. 'video': movimiento a partir de esa foto.
ESCENA = ("Setting: central Spain 14 million years ago (Middle Miocene), late dry season. A shrinking muddy waterhole "
          "in an open, dry savanna-like landscape: cracked pale mud at the shore, sparse dry grass, a few reeds at the "
          "water's edge, scattered flat-topped trees, low dry hills on the horizon, warm low sun, light haze.")


# Piezas comunes para los demás planos
FOTO = ("Image 1 is a low-poly 3D previsualisation render. {ref}"
        "Recreate Image 1 as a photorealistic wildlife documentary photograph, as if shot on location with a 35 mm lens. "
        "Keep EXACTLY the camera position, framing and composition of Image 1: every animal in the same place, size, orientation and pose, "
        "the same water edge, slopes and horizon line, the same sun direction. Replace only the low-poly look with real-world detail. "
        + ESCENA + " ")
FOTO_FIN = (" Natural light, real skin and fur, real mud and water. Do not add animals that are not in Image 1. "
            "No people, no text, no watermark, no stylisation.")
ULT = ("Image 1 is a photograph. {ref}Produce the SAME photograph taken five seconds later from the same locked tripod: identical camera, "
       "framing, landscape, trees, ground, water edge, light and shadows, and the same individual animals in the same places. "
       "Each animal keeps exactly the same size in the frame and the same body position, with its feet where they were; do not enlarge, "
       "shrink or move any body. Change only these small things: ")
ULT_FIN = " Photorealistic, same grading as Image 1. No people, no text."
VID = ("Natural-history documentary footage, real-time speed, camera locked on a tripod: no camera movement, no zoom, no cut. "
       "The clip goes smoothly from the first frame to the last frame; nothing else in the landscape changes. ")
VID_FIN = " No new animals, no people. Audio: quiet natural ambience only - light wind, water, distant birds. No music, no voice."
RINO = ("a Prosantorhinus, a small Miocene rhinoceros built like a small hippo: barrel-shaped body, very short stocky legs, "
        "large head held low, small ears, smooth grey skin with a few folds, and NO horn")
CABALLO = ("Anchitherium, small primitive horses, slender and lightly built, with THREE toes on each foot (a central hoof flanked by "
           "two smaller side hooves), brown coat with faint darker vertical stripes on the flanks, pale belly, short upright mane and a tail ending in a dark tuft")
OSO = ("an Amphicyon, a 'bear-dog': a massive animal with the heavy body, deep chest, humped shoulders and thick neck of a brown bear, "
       "thick short limbs with broad flat-footed bear paws, a long robust dog-like muzzle with a black nose and small rounded ears, "
       "and a long, thick, bushy tail like a wolf's; shaggy brown fur with paler throat and belly. It is NOT a cat or a lion: no feline face, "
       "no slender body, no thin tail")

PLANOS = {
 '03_mastodontes': {
  'refs': ['gomphotherium.jpeg'],
  'fotograma': (
    "Image 1 is a low-poly 3D previsualisation render. Image 2 is a paleoart reference showing what Gomphotherium looked like. "
    "Recreate Image 1 as a photorealistic wildlife documentary photograph, as if shot on location with a 35 mm lens. "
    "Keep EXACTLY the camera position, framing and composition of Image 1: the same two animals in the same places, "
    "sizes, orientations and poses, the same waterhole edge at the right, the same slope and horizon line, the same sun direction. "
    "Replace only the low-poly look with real-world detail, taking the animal's appearance from Image 2. "
    + ESCENA + " "
    "The animals are two Gomphotherium, extinct relatives of elephants. Anatomy that must be correct and clearly visible on both: "
    "FOUR tusks each - two upper tusks pointing forward and down, and two shorter, straight lower tusks side by side at the tip "
    "of a long, protruding lower jaw; a trunk clearly shorter and thicker than a modern elephant's, resting on the lower jaw; "
    "small ears; long, low body; wrinkled grey-brown skin with dried mud. They are NOT modern elephants. "
    "Natural light, real skin, real mud and water with reflections. No people, no text, no watermark, no stylisation."),
  'video': (
    "Natural-history documentary footage, real-time speed, locked-off camera on a tripod. "
    "Two Gomphotherium, extinct four-tusked relatives of elephants, at a muddy waterhole in a dry Miocene savanna. "
    "The nearer animal slowly lowers its head and sweeps its short trunk over the cracked mud, then shifts its weight and takes one slow step. "
    "The farther animal dips its trunk into the water, drinks, and lifts its head slightly; water drips from the trunk. "
    "Ears flap slowly, tails swish, ripples spread across the water, a little dust drifts, reeds sway in a light breeze. "
    "Both animals keep their anatomy throughout: four tusks each (two upper, two shorter lower tusks on a long lower jaw) and a short trunk. "
    "Heavy, slow, elephant-like weight. No camera movement, no cuts, no new animals, no people, no morphing. "
    "Audio: quiet ambience only - wind, water, low rumbles, distant birds. No music, no voice."),
  'ultimo': (
    "Image 1 is a photograph of two Gomphotherium at a waterhole. Image 2 is a paleoart reference of the animal's anatomy. "
    "Produce the SAME photograph taken five seconds later from the same locked tripod: identical camera, framing, landscape, trees, "
    "ground cracks, grass, water edge, light and shadows, and the same two individual animals standing in the same places. "
    "Change only these small things: "
    "(1) the nearer animal has raised its head a little, so its head is in clean side profile and its trunk hangs relaxed with the tip "
    "just above the ground; its body and feet have NOT moved; "
    "(2) the farther animal has lifted its trunk out of the water and curled the tip up toward its mouth, water dripping; "
    "concentric ripples on the water where the trunk was. "
    "Each animal keeps exactly the same size in the frame and the same body outline and position as in Image 1, with its feet on the "
    "same ground cracks; do not enlarge, shrink or move either body. Only heads and trunks differ. "
    "Both animals stay in side profile and must show, clearly separated against the background: two upper tusks pointing forward and down, "
    "AND a long lower jaw that protrudes forward beneath the trunk, ending in two shorter straight lower tusks side by side. Four tusks each. "
    "Trunk shorter and thicker than a modern elephant's. Photorealistic, same grading as Image 1. No people, no text."),
  'video_fl': (
    "Natural-history documentary footage, real-time speed, camera locked on a tripod: no camera movement, no zoom, no cut. "
    "The clip goes smoothly from the first frame to the last frame; nothing else in the landscape changes. "
    "Two gomphotheres (Gomphotherium, four-tusked Miocene proboscideans) at a muddy waterhole. They stay where they are, in side profile, "
    "and never turn toward the camera. "
    "0-2 s: the nearer animal slowly raises its head from the ground, trunk swinging gently; the farther animal keeps its trunk in the water, drinking. "
    "2-5 s: the nearer animal holds its head up and shifts its weight without walking; the farther animal lifts its trunk out of the water "
    "and curls the tip toward its mouth, water dripping and ripples spreading. "
    "Slow, heavy movement; ears flap once; tails swish; reeds and dry grass move slightly in the breeze. "
    "Anatomy stays constant in every frame: each animal has two upper tusks and a long protruding lower jaw carrying two shorter lower tusks "
    "(four tusks), and a short thick trunk. Number, length and position of tusks never change. No new animals, no people. "
    "Audio: quiet ambience only - light wind, water dripping, a low rumble, distant birds. No music, no voice."),
 },
 '01_transicion': {
  'render': '01a_madrid_hoy', 'render_final': '01b_mismo_lugar_14ma', 'refs': [], 'seg': 8,
  'fotograma': (
    "Image 1 is a low-poly 3D render of an aerial view of present-day Madrid, Spain, seen from above the Casa de Campo park looking "
    "north-east. Recreate it as a photorealistic aerial photograph taken from a helicopter on a clear day. Keep EXACTLY the camera "
    "position, framing, horizon line and layout of Image 1. Keep each element where it is: the oval lake of Casa de Campo with its "
    "fountain jet in the foreground; the green park with scattered holm oaks and pines around it; the Manzanares river running "
    "diagonally with its bridges; the dense city beyond with terracotta roofs; the Royal Palace and the Almudena cathedral on the rise "
    "above the river; the towers of Plaza de Espana; four skyscrapers on the far-left horizon; the Guadarrama mountain range along the "
    "horizon. Real-world detail, natural light. No text, no labels, no watermark."),
  'ultimo': (
    "Image 1 is a low-poly 3D render of a landscape 14 million years ago. Image 2 is an aerial photograph of the same place today, taken "
    "from the identical camera. Produce a photorealistic aerial photograph of the landscape of Image 1, with the same camera, the same "
    "horizon line and the same mountain range on the horizon as Image 2, and the same light and colour grading as Image 2. "
    "Content as in Image 1: no city, no buildings, no roads, no bridges, no river; an open, dry, orange-ochre savanna plain with sparse dry "
    "grass, bare reddish soil and shallow dry channels; one small waterhole exactly where the lake is in Image 2 but smaller, ringed by a few "
    "scattered flat-topped trees; the mountains pale and hazy. No animals visible at this distance. No text, no watermark."),
  'video_fl': (
    "Locked aerial camera: no camera movement, no zoom, no cut. A continuous time-lapse through deep time from the first frame to the last frame: "
    "the city fades and dissolves into bare ground, the green park dries and thins out, the river dries up, the lake shrinks into a small "
    "waterhole, and the land turns into an orange dry savanna. The horizon and the mountain range stay fixed throughout. "
    "Smooth, gradual transformation with no flashes. No people, no text. "
    "Audio: soft wind and a low sustained tone that fades; no music, no voice."),
 },
 '02_charca_general': {
  'refs': [], 'seg': 5,
  'fotograma': FOTO.format(ref="") + (
    "Wide establishing shot. Keep the outline of the waterhole, the cracked mud around it, the reeds at the shore, the scattered trees, "
    "the eroded dry mountain range on the horizon and the few birds in the sky. The animals are small in the frame; keep each one exactly "
    "where it is: three short-legged, hornless, hippo-shaped rhinoceroses (two wading in the near shallows, one on the right shore) and three "
    "four-tusked gomphotheres, elephant relatives, at the far-left shore.") + FOTO_FIN,
  'ultimo': ULT.format(ref="") + (
    "the birds in the sky are in different positions; fresh ripples spread around the two wading rhinoceroses, which have moved their heads "
    "slightly; the reeds lean a little in the breeze.") + ULT_FIN,
  'video_fl': VID + (
    "Wide shot of a waterhole in a dry Miocene savanna. Small hornless rhinoceroses wade slowly in the shallows, ripples spreading; "
    "gomphotheres at the far-left shore sway their trunks; birds glide across the sky; heat haze shimmers above the plain; reeds move in the breeze. "
    "All animals stay small, slow and in their places.") + VID_FIN,
 },
 '04_rinoceronte': {
  'refs': ['prosantorhinus.jpg'], 'ultimo_refs': False, 'seg': 5,
  'fotograma': FOTO.format(ref="Image 2 is a paleoart reference showing what Prosantorhinus looked like. ") + (
    "The animal standing in the water is " + RINO + ", as in Image 2. It stands belly-deep in the shallows, in side view, exactly where it "
    "is in Image 1. The tiny animals far in the background are small horses; keep them tiny and distant. A few birds in the sky.") + FOTO_FIN,
  'ultimo': ULT.format(ref="") + (
    "the rhinoceros keeps exactly the same skin colour, wet sheen and texture as in Image 1; it has lowered its muzzle to the water and is drinking, ripples spreading from its mouth, one ear turned back; the birds in "
    "the sky are in different positions. It is still " + RINO + ".") + ULT_FIN,
  'video_fl': VID + (
    "A Prosantorhinus, a small hornless Miocene rhinoceros with a barrel body and very short legs, stands belly-deep in a waterhole. "
    "0-2 s: it stands still, ears flicking, water lapping at its flanks. 2-5 s: it slowly lowers its muzzle to the water and drinks, ripples spreading. "
    "It stays in the same place, in side view. Its shape never changes: no horn, short legs, heavy low head. Birds cross the sky, reeds sway.") + VID_FIN,
 },
 '05_caballos': {
  'refs': ['anchitherium.jpeg'], 'seg': 5,
  'fotograma': FOTO.format(ref="Image 2 is a paleoart reference showing what Anchitherium looked like. ") + (
    "The two animals at the shore are " + CABALLO + ", as in Image 2. They are clearly smaller and lighter than a modern horse. "
    "Their feet are visible on the dry mud, showing the three toes.") + FOTO_FIN,
  'ultimo': ULT.format(ref="Image 2 is a paleoart reference of the animal's anatomy. ") + (
    "the horse nearer the camera has lowered its head toward the ground; the other has turned its head to look toward the camera with ears "
    "pricked; both tails are in a different position. They are still " + CABALLO + ".") + ULT_FIN,
  'video_fl': VID + (
    "Two Anchitherium, small three-toed Miocene horses with faintly striped brown coats, stand at the shore of a waterhole. "
    "0-2 s: both stand alert, ears turning, tails swishing. 2-5 s: the nearer one slowly lowers its head toward the ground; the other turns its head "
    "to look toward the camera, ears pricked. They stay in their places and do not walk away. Their shape never changes: small, slender, three toes "
    "on each foot, short upright mane, tufted tail. Reeds sway, light ripples on the water.") + VID_FIN,
 },
 '06_perro_oso': {
  'refs': ['amphicyon.jpg'], 'ultimo_refs': False, 'seg': 5,
  'fotograma': FOTO.format(ref="Image 2 is a paleoart reference showing what Amphicyon looked like. ") + (
    "The animal is " + OSO + ", as in Image 2 but keeping the long tail of Image 1. It stands in side profile exactly as in Image 1, "
    "on dry ground with sparse dry grass; there is no water in this shot.") + FOTO_FIN,
  'ultimo': ULT.format(ref="") + (
    "the animal keeps exactly the same fur, colour, head shape and bushy tail as in Image 1; it has lowered its head slightly and opened its mouth a little, panting; one front paw is lifted as if about to step; its tail has "
    "swung slightly; the dry grass leans in the breeze. It is still " + OSO + ".") + ULT_FIN,
  'video_fl': VID + (
    "An Amphicyon, a Miocene 'bear-dog' with a heavy bear-like body, a wolf-like head and a long thick tail, stands in dry grass watching something off-frame. "
    "0-2 s: it stands still, nostrils and ears moving, tail swaying slowly. 2-5 s: it lowers its head slightly, opens its mouth to pant and lifts one "
    "front paw as if about to step. It stays in the same place, in side profile. Its shape never changes: bear-like body, long tail, long muzzle. "
    "Dry grass moves in the breeze, a little dust drifts.") + VID_FIN,
 },
}

# Tramos del vuelo de dron: el clip de la escena 3D manda en cámara y posiciones; las imágenes, en el aspecto.
# Lo que no debe heredar la foto del render 3D (el v1 conservó árboles de discos y suelo de hexágonos)
SIN_3D = (
    "From Image 1 take ONLY the layout: camera position and height, horizon line, the shape and position of the water, the position, size and "
    "orientation of every animal, where the trees and reed clumps stand, the sun direction and which areas are in shade. "
    "Take NOTHING of the surface look of Image 1, which is deliberately crude. Specifically: "
    "GROUND - no tiled, hexagonal or repeated pattern; real dried mud with irregular natural cracks, dust, pebbles, animal tracks, tufts of dry "
    "yellow grass, dark wet mud at the water's edge. "
    "TREES - no flat stacked discs or polygon crowns; real umbrella-crowned savanna trees with twisted trunks, fine branches and small leaves, "
    "of varied size and shape, hazy with distance. "
    "REEDS - no cones or spikes; real thin reeds and sedges, bending, some dry and broken. "
    "WATER - real shallow muddy water reflecting sky, trees and animals, with soft ripples. "
    "SKY - a real hazy late-afternoon sky. "
    "The result must be indistinguishable from a frame of a real nature documentary: no computer-graphics, video-game or 3D-render look anywhere. ")
GOMPHO = ("a Gomphotherium, an extinct four-tusked relative of elephants: two upper tusks pointing forward and down, and two shorter straight lower "
          "tusks side by side at the tip of a long lower jaw; a short, thick trunk; small ears; column-like legs; wrinkled grey-brown skin with dried mud")

VUELO = {
 'C_mastodonte': (
    "Photorealistic natural-history documentary footage, filmed from a small drone flying very low. "
    "Follow the reference video exactly for the camera path, speed and framing and for the position of every animal: "
    "the camera approaches a large animal from behind while it drinks at the edge of a waterhole, passes between its hind legs, "
    "under its belly and out between its front legs beside its head, then continues low over the water. "
    "Ignore the low-poly look of the reference video: render everything as real-world footage with the appearance of the reference photo "
    "(the same skin, mud, water, light and dry savanna with flat-topped trees). "
    "The animal is a Gomphotherium, an extinct four-tusked relative of elephants, as in the reference drawing: two upper tusks pointing "
    "forward and down, and two shorter straight lower tusks side by side at the tip of a long lower jaw; a short, thick trunk; column-like legs; "
    "wrinkled grey-brown skin with dried mud. As the camera passes under it, the legs, the belly, the long lower jaw, the four tusks and the trunk "
    "are seen from below, very close. A second Gomphotherium stands at the shore a little further away. "
    "Central Spain, 14 million years ago, late dry season, warm low sun. One smooth continuous camera move, no cuts, no people, no text. "
    "Audio: quiet ambience only - light wind, water, a low rumble, distant birds. No music, no voice."),
 # el primer fotograma (ya realista) fija el aspecto; el clip 3D, solo el movimiento
 'C_mastodonte_primer': (
    "Real-world natural-history documentary footage filmed from a small drone flying very low. The first frame is the start of the shot: "
    "keep its photorealistic look - real skin, mud, water, light - in every frame until the end. "
    "Take ONLY the camera movement from the reference video: its path, speed and framing, and where each animal stands. Never show the "
    "low-poly, computer-graphics look of the reference video. "
    "The camera flies forward toward the animal that is drinking at the edge of the waterhole, seen from behind; it passes between its hind legs, "
    "under its belly and out between its front legs beside its lowered head, then continues low over the water. "
    "The animal is a Gomphotherium, an extinct four-tusked relative of elephants: two upper tusks pointing forward and down, and two shorter straight lower tusks side by side at the tip of a long lower jaw; a short, thick trunk; column-like legs; wrinkled grey-brown skin with dried mud. "
    "As the camera passes under it, the legs, the belly, the long lower jaw, the four tusks and the trunk are seen from below, very close. "
    "A second Gomphotherium stands at the shore a little further away. One smooth continuous camera move, no cuts, no people, no text. "
    "Audio: quiet ambience only - light wind, water, a low rumble, distant birds. No music, no voice."),
 # solo el clip 3D, pedido como transformación de vídeo a vídeo
 'C_mastodonte_transforma': (
    "Turn this 3D previsualisation into photorealistic natural-history documentary footage, as if filmed on location from a small drone. "
    "Keep exactly the camera move, the timing, the framing and the position of every animal in the video. Replace the low-poly, "
    "computer-graphics look with the real world: real skin, real cracked mud, real water with reflections, real reeds and flat-topped trees, "
    "warm low sun, dry savanna in central Spain 14 million years ago. "
    "The camera flies toward an animal drinking at the edge of a waterhole, seen from behind, passes between its hind legs, under its belly "
    "and out between its front legs beside its lowered head, then continues low over the water. "
    "The animal is a Gomphotherium, an extinct four-tusked relative of elephants: two upper tusks pointing forward and down, and two shorter straight lower tusks side by side at the tip of a long lower jaw; a short, thick trunk; column-like legs; wrinkled grey-brown skin with dried mud. "
    "A second Gomphotherium stands at the shore a little further away. One continuous shot, no cuts, no people, no text. "
    "Audio: quiet ambience only - light wind, water, a low rumble, distant birds. No music, no voice."),
}

# Vuelo completo (7 dic 2026): cada tramo = primer fotograma realista + clip 3D del tramo como referencia de movimiento.
# El primer fotograma de cada tramo es el último del tramo anterior ya generado (B sale del final de la transición).
V_INI = ("Real-world natural-history documentary footage filmed from a small drone. The first frame is the start of the shot: keep its "
         "photorealistic look - real skin and fur, real mud, water, vegetation and light - in every frame until the end. "
         "Take ONLY the camera movement from the reference video: its path, speed and framing, and where each animal is and how it moves. "
         "Never show the low-poly, computer-graphics look of the reference video: no polygon trees, no tiled ground, no flat colours. "
         "Central Spain 14 million years ago, dry savanna with scattered flat-topped trees, late dry season, warm low sun. ")
V_FIN = " One smooth continuous camera move, no cuts, no people, no text. Audio: natural ambience only - {audio}. No music, no voice."
VUELO.update({
 'B_descenso': (V_INI +
    "The shot starts high above the dry orange plain, looking down at a small waterhole ringed by a few trees. The drone descends steadily "
    "toward the waterhole in a wide, gentle curve: the plain, the dry grass and the trees grow larger, it skims just above the treetops and "
    "levels out two metres above the cracked mud of the shore. As it gets close, a small herd of large animals is seen at the water: each is "
    + GOMPHO + ". The drone ends behind the nearest one, which drinks with its front feet at the water's edge, seen from behind. "
    "The clip ends exactly on the last frame." + V_FIN.format(audio="wind rushing softly during the descent, then water, distant birds and low rumbles")),
 'D_rinocerontes': (V_INI +
    "The drone flies low and steadily forward over the still water of the waterhole, leaving the large animal behind, toward the far shore. "
    "There, among reeds, two animals stand in the shallows, each " + RINO + ". The camera passes close to them at water level - one drinks, "
    "the other wades belly-deep - and turns gently along the shore. Beyond the water, on open cracked ground beside a dense green thicket of "
    "bushes, three small horses come into view in the distance." + V_FIN.format(audio="water lapping, a snort, light wind, distant birds")),
 'E_caballos': (V_INI +
    "The drone leaves the water and flies low and slowly over the cracked mud toward three small horses standing near a dense green thicket "
    "of bushes; two are close, seen from behind, the third further off to the right. They are " + CABALLO + ". The horses have stopped "
    "drinking and are uneasy: heads high, ears pricked, staring at the thicket, shifting their weight, stamping, sidestepping, tails flicking. "
    "The camera drifts past them toward the thicket. In the last second they wheel round and bolt out of frame at full gallop, raising dust, "
    "as a large dark animal breaks out of the bushes." + V_FIN.format(audio="light wind, horses snorting, hooves on dry ground")),
 'F_persecucion': (V_INI +
    "A predator bursts out of the thicket and charges across the cracked mud: " + OSO + ". It runs at a heavy, bounding gallop, chasing the "
    "small horses that flee far ahead in a cloud of dust. The drone swings round and flies alongside it at shoulder height, close: muscles "
    "and fur moving, dust and dried mud flying from its paws. Then the drone lifts a little and falls behind, watching it run away across the "
    "open plain after the horses, small in the distance under their dust. Every animal's feet grip the ground: no sliding." 
    + V_FIN.format(audio="heavy footfalls, panting, distant galloping hoofbeats, wind")),
 'G_subida': (V_INI +
    "The drone rises steadily and pulls back, higher and higher. Below, the predator - " + OSO + " - slows to a heavy trot and gives up the "
    "chase, a small figure on the wide plain; the horses are gone, only their dust hangs in the distance. The view opens over the whole "
    "savanna: scattered flat-topped trees with long shadows, dry grass, the waterhole coming into view at the lower right. Calm, wide, late light."
    + V_FIN.format(audio="wind rising with the altitude, the plain falling quiet")),
})

# Fotograma del vuelo 3D -> foto realista
VUELO_FOTO = {
 'C_mastodonte': (
    "Image 1 is a rough layout sketch exported from a 3D previsualisation. Image 2 is a real photograph that shows the true look of this place "
    "and of these animals. Image 3 is a paleoart reference for the animal's anatomy. "
    "Make a real wildlife-documentary photograph of the scene laid out in Image 1, shot from a small drone two metres above the ground with a 24 mm lens. "
    + SIN_3D +
    "Colour, texture and light as in Image 2: a dry savanna in central Spain 14 million years ago, late dry season, warm low sun, light haze. "
    "Animals, exactly where Image 1 puts them and no others: in the centre, seen from behind, with its front feet at the water's edge, drinking, "
    + GOMPHO + ". To the right, standing in the shallows, a second Gomphotherium seen side-on; a smaller young one walking on the shore; "
    "one more at the right edge of the frame. A few birds in the sky. No people, no text, no watermark, no stylisation."),
 'C_mastodonte_v1': (
    "Image 1 is a frame from a low-poly 3D previsualisation. Image 2 is a photograph that shows the real look of this place and of these animals. "
    "Image 3 is a paleoart reference for the animal's anatomy. "
    "Recreate Image 1 as a photorealistic wildlife documentary photograph taken from a small drone two metres above the ground. "
    "Keep EXACTLY the camera position, framing and composition of Image 1: the animal seen from behind in the same place and at the same size, "
    "drinking at the edge of the waterhole; the second animal further away at the shore; the water, the reeds, the slopes and the horizon line "
    "where they are. Replace only the low-poly look with real-world detail, taking skin, mud, water, vegetation and light from Image 2. "
    "The animal is a Gomphotherium, an extinct four-tusked relative of elephants: two upper tusks pointing forward and down, and two shorter straight lower tusks side by side at the tip of a long lower jaw; a short, thick trunk; column-like legs; wrinkled grey-brown skin with dried mud. "
    "Dry savanna with scattered flat-topped trees, cracked pale mud, warm low sun. No people, no text, no watermark, no stylisation."),
}


# Fotos clave del vuelo v2 (7 dic 2026): una foto validada en cada corte, con el animal en primer plano.
# Imagen 1 = fotograma 3D desenfocado (solo composición), imagen 2 = foto ya aprobada de la primera tanda (aspecto), imagen 3 = paleoarte.
K_INI = ("Image 1 is a rough, blurred layout sketch exported from a 3D previsualisation. Image 2 is a real photograph that shows the true look "
         "of this place and of this animal. Image 3 is a paleoart reference for the animal's anatomy. "
         "Make a sharp, real wildlife-documentary photograph of the scene laid out in Image 1, shot from a small drone flying very low. ")
K_FIN = (" Colour, texture and light as in Image 2: dry savanna in central Spain 14 million years ago, late dry season, warm low sun, light haze. "
         "Sharp focus, natural light. No people, no text, no watermark, no stylisation.")
VUELO_FOTO.update({
 'K00_madrid': (
    "Image 1 is a rough, blurred layout sketch exported from a 3D model of Madrid. Image 2 is a photograph that shows the look wanted "
    "(light, colour, level of detail), but its lake is wrong: do not copy its round lake or its fountain. "
    "Make a sharp, real aerial photograph of present-day Madrid, taken from a drone high above the Casa de Campo park looking north-east, "
    "on a clear day. Take the layout from Image 1 exactly: camera position and height, the horizon line, the outline of the mountains, "
    "the lake of the Casa de Campo with the same irregular outline and at the same place and size as in Image 1 (calm water, NO fountain, no jet), "
    "the park of holm oaks and pines around it with paths, the Manzanares river crossing the frame beyond the park with its bridges, "
    "and beyond the river the dense city of red-tiled roofs: the Royal Palace and the Almudena cathedral on the bluff above the river, "
    "the towers of the Plaza de Espana, and far away at the left the four skyscrapers of the Cuatro Torres business area. "
    "The Sierra de Guadarrama closes the horizon. Take nothing of the crude surface look of Image 1: real trees, real buildings at real scale, "
    "real water, real haze. It must be indistinguishable from a real aerial photograph. No people, no text, no watermark."),
 'K08_mioceno': (
    "Image 1 is a real aerial photograph of present-day Madrid. Image 2 is a rough, blurred layout sketch of the same view 14 million years ago. "
    "Produce the SAME photograph from exactly the same camera, with the same horizon line, the same mountains with the same outline, and the same "
    "sky and light, but as this place was 14 million years ago (Middle Miocene), before any human: no city, no buildings, no roads, no paths, "
    "no bridges, no park. An immense open, dry savanna-like plain of orange and ochre earth, pale dry grass, sparse scrub and scattered "
    "flat-topped trees, crossed by a few dry, braided stream beds. Where the lake is in Image 1 there is now ONE small muddy waterhole, much "
    "smaller than the lake, at the place Image 2 shows, ringed by a few trees and reeds; no other water anywhere and no river. "
    "Keep the relief of the land and the position of the mountains exactly as in Image 1 so that the two photographs line up. "
    "Photorealistic, same grading as Image 1. No animals large enough to see, no people, no text."),
 'K24_mastodonte': (K_INI + SIN_3D +
    "The camera hovers half a metre above the still water of a waterhole. At the right of the frame, standing on the muddy shore and seen "
    "side-on facing left, exactly where Image 1 puts it and at the same size, one large animal drinks with the tip of its trunk in the water: "
    + GOMPHO + ". All FOUR tusks must be clearly visible, as in Images 2 and 3. It is NOT a modern elephant: its head is longer and lower, "
    "its ears are small, its trunk is short and its lower jaw is long and carries two tusks. Its reflection lies on the water, with ripples "
    "around the trunk. On the far shore, reeds and a line of flat-topped trees. A few birds in the sky; nothing else in the sky. No other large animal." + K_FIN),
 'K28_rinoceronte': (K_INI + SIN_3D +
    "The camera is just above the water near the far shore of a waterhole. Left of centre, wading belly-deep in the shallows and seen side-on "
    "facing left with its head low to the water, exactly where Image 1 puts it and at the same size: " + RINO + ". There is NO horn of any size "
    "on its nose or forehead: the top of the head is smooth. A second identical animal stands further back on the shore at the left, small. "
    "Reeds at the water's edge, dry ground and flat-topped trees behind. Its reflection lies on the water." + K_FIN),
 'K35_caballos': (K_INI + SIN_3D +
    "The camera is two metres above the cracked mud beside a waterhole whose edge curves through the lower left of the frame. In the foreground, "
    "seen from behind and walking away from the camera, exactly where Image 1 puts them and at the same size, two " + CABALLO + ". "
    "A third stands further away at the right, side-on. They are tense: heads high, ears pricked toward a dense thicket of green bushes that "
    "stands in the middle distance ahead of them, with flat-topped trees behind it. They are NOT zebras and NOT modern horses: small, about "
    "one metre at the shoulder, slender." + K_FIN),
 'K40_perro_oso': (K_INI + SIN_3D +
    "The camera flies one metre above open cracked mud alongside a single large predator seen side-on, running to the right at a heavy gallop, "
    "exactly where Image 1 puts it and at the same size, dust and flakes of dried mud flying from its paws: " + OSO + ". "
    "The long bushy tail streaming behind it and the long dog-like muzzle must be clearly visible: it is NOT a bear - a bear has a short face "
    "and no visible tail. A dense thicket of green bushes stands at the upper left, flat-topped trees along the horizon." + K_FIN),
})


# Segundo intento de las fotos clave (v2): en el v1 el modelo ignoró las referencias (elefante actual, rinoceronte con cuerno) o
# heredó el aspecto 3D (caballos, suelo del perro-oso). Ahora la imagen 1 es la foto ya aprobada y se pide el mismo animal recompuesto.
C_INI = ("Image 1 is a real photograph: it shows the exact animal species and the exact look wanted (light, ground, water, vegetation). "
         "Image 2 is a rough, blurred layout sketch from a 3D previsualisation. Image 3 is a paleoart reference of the same animal. "
         "Make a new photograph from the same shoot as Image 1 - the same species, the same place, the same light, the same camera quality - "
         "but composed as in Image 2. From Image 2 take only the camera position, the horizon and the position, size and orientation of each "
         "animal; take nothing of its crude look (no tiled ground, no polygon trees, no flat water). ")
C_FIN = " Real, sharp wildlife-documentary photograph. No people, no text, no watermark, no stylisation."
VUELO_FOTO.update({
 'K24_mastodonte_c': (C_INI +
    "Composition: the camera hovers half a metre above the still water of the waterhole. At the right of the frame, on the muddy shore, one "
    "animal stands side-on facing LEFT and drinks with the tip of its trunk in the water; its reflection lies on the water, with ripples. Far "
    "shore with reeds and flat-topped trees. "
    "The animal is a copy of the animals in Image 1, a Gomphotherium, NOT a modern elephant: a long, low head; a long lower jaw that sticks "
    "out forward and carries two short straight tusks at its tip; two longer upper tusks pointing forward and down; so FOUR tusks, all "
    "visible in this side view; a short thick trunk lying over the lower jaw; small ears; a long low body. If it looks like an African or "
    "Asian elephant, it is wrong." + C_FIN),
 'K28_rinoceronte_c': (C_INI +
    "Composition: the camera is just above the water near the far shore. Left of centre, one animal wades belly-deep in the shallows, side-on "
    "facing LEFT, head low to the water; its reflection lies on the water. A second one stands small on the shore further left. Reeds at the "
    "water's edge and flat-topped trees behind. "
    "The animals are copies of the animal in Image 1, a Prosantorhinus: a small hornless rhinoceros built like a small hippo, barrel-shaped, "
    "with very short legs and a smooth head. NO horn at all - the nose and forehead are smooth and rounded. If it has a horn or looks like a "
    "white or black rhino, it is wrong." + C_FIN),
 'K35_caballos_c': (C_INI +
    "Composition: the camera is two metres above the cracked mud beside the waterhole, whose edge curves through the lower left corner. "
    "In the foreground, seen from BEHIND and walking away from the camera, two animals side by side; a third stands further away at the right, "
    "side-on. All three hold their heads high with ears pricked toward a dense thicket of green thorny bushes in the middle distance ahead; "
    "flat-topped trees behind it. "
    "The animals are copies of the animals in Image 1, Anchitherium: small primitive horses about one metre at the shoulder, slender, brown "
    "with faint darker stripes on the flanks, pale belly, short upright mane, tail with a dark tuft." + C_FIN),
 'K40_perro_oso_foto': (
    "Image 1 is a computer-generated frame: its animal is right, but its ground and trees look like a video game. Image 2 is a real photograph "
    "of the same animal in the same place. Re-shoot Image 1 as a real photograph. Keep the animal of Image 1 exactly: the same position, size "
    "and running pose, the same anatomy - heavy bear-like body, long dog-like muzzle, long thick bushy tail streaming behind - with real fur "
    "as in Image 2. Keep the camera, the horizon and the composition. Replace everything else with the real world of Image 2: real dried mud "
    "with irregular natural cracks (no tiles, no polygons, no repeated pattern), dust and flakes of mud kicked up under the paws, real tufts of "
    "dry grass, a real dense thorny thicket at the upper left, real flat-topped savanna trees with fine branches along the horizon, a real hazy "
    "sky, warm low sun. It must be indistinguishable from a frame of a nature documentary. No people, no text, no watermark."),
})


# Retoques puntuales (v3): se edita la foto anterior cambiando una sola cosa.
VUELO_FOTO.update({
 'K24_mastodonte_cabeza': (
    "Image 1 is a photograph whose animal is wrong: it shows a modern elephant. Images 2 and 3 show the correct animal, a Gomphotherium "
    "(in Image 2, real photographs of it; Image 3, a paleoart reconstruction). Edit Image 1. Keep exactly the camera, the water, the shore, "
    "the trees, the light, and the animal's body, legs, position and size. Rebuild ONLY the animal's head so that it matches the heads in "
    "Image 2: (1) a long lower jaw that projects forward beyond the mouth like a narrow shovel, carrying two short straight tusks side by "
    "side at its tip; (2) two upper tusks, fairly straight, pointing forward and down; (3) a short, thick trunk lying over the lower jaw, "
    "its tip touching the water; (4) small ears and a longer, lower, flatter skull than an elephant's. FOUR tusks must be countable in the "
    "picture. Update the reflection in the water to match the new head. Photorealistic, same grading as Image 1. No text."),
 'K40_perro_oso_suelo': (
    "Image 1 is almost a real photograph, but its ground is wrong: a regular pattern of raised polygonal tiles with stamped circles, like a "
    "video-game texture. Keep everything else exactly as it is: the animal, its pose, fur, tail and shadow, the dust, the thicket, the trees, "
    "the tufts of grass, the sky and the light. Replace ONLY the ground surface with real dried mud as in Image 2: pale and dusty, with fine "
    "irregular natural cracks of varied sizes, loose dirt, scattered pebbles and a few animal tracks; no regular pattern, no circles, no "
    "raised tiles. Photorealistic, same grading as Image 1. No text."),
})


# Vuelo v2 (7 dic 2026): cada tramo = primer fotograma + último fotograma (fotos clave validadas) + clip 3D del tramo.
V2_FIN = " The clip ends exactly on the last frame." + V_FIN
VUELO.update({
 # sin vídeo de referencia: cámara fija, lo que cambia es el tiempo
 'A2_viaje': (
    "Real aerial footage from a drone hovering high above the Casa de Campo park in Madrid, almost perfectly still. The shot is a journey "
    "14 million years back in time, seen as one continuous time-lapse running backwards. The first frame is Madrid today; the last frame is "
    "exactly the same view 14 million years ago. The mountains, the horizon and the camera never move. "
    "The change is gradual and continuous over the whole clip - never a cut, a flash, a wipe or a sudden dissolve. In order: the traffic, "
    "the roads and the newest buildings fade and sink back into the ground from the outskirts inward, the skyscrapers go, then the old city "
    "thins to scattered villages and vanishes; the park's trees thin out one by one; the green dries to ochre and orange; the river dwindles "
    "to dry braided stream beds; the lake shrinks into one small muddy waterhole ringed by a few flat-topped trees. Meanwhile clouds race "
    "across the sky and shadows sweep over the land as days and seasons flicker past, then calm down at the end. Photorealistic throughout. "
    "No people, no text. Audio: a deep rushing wind, like time rewinding, that settles into the quiet of an empty savanna - light wind, "
    "distant birds. No music, no voice."),
 'B2_descenso': (V_INI +
    "The shot starts high above the dry orange plain, looking down at one small waterhole ringed by a few trees. The drone descends steadily "
    "toward that same waterhole in a wide, gentle curve: the plain, the dry grass and the trees grow larger, it skims just above the "
    "treetops and levels out two metres above the cracked mud of the shore. There is only ONE waterhole from start to end. As it gets "
    "close, a small herd of large animals is seen at the water: each is " + GOMPHO + ". The drone ends behind the nearest one, which drinks "
    "with its front feet at the water's edge, seen from behind." + V2_FIN.format(audio="wind rushing softly during the descent, then water, distant birds and low rumbles")),
 'C2_mastodonte': (V_INI +
    "The camera flies forward, very low, toward the animal that is drinking at the edge of the waterhole, seen from behind; it passes between "
    "its hind legs, under its belly and out between its front legs beside its lowered head, then continues low over the water toward a second "
    "animal that drinks at the shore on the right, and ends close beside it, side-on. Both animals are " + GOMPHO + ". They are not modern "
    "elephants. As the camera passes under the first one, the legs, the belly, the long lower jaw, the four tusks and the trunk are seen "
    "from below, very close." + V2_FIN.format(audio="light wind, water, a low rumble, heavy breathing, distant birds")),
 'D2_rinoceronte': (V_INI +
    "The drone leaves the large four-tusked animal drinking at the right and flies low and steadily forward over the still water of the "
    "waterhole toward the far shore, where among reeds an animal wades in the shallows with its head low to the water: "
    + RINO + ". A second one stands on the shore behind it. The drone arrives close to it at water level."
    + V2_FIN.format(audio="water lapping, a snort, light wind, distant birds")),
 'E2_caballos': (V_INI +
    "The drone passes the hornless rhinoceros wading in the shallows, turns gently along the shore, leaves the water and flies low over the "
    "cracked mud toward three small horses that stand near a dense thicket of green thorny bushes. They are " + CABALLO + ". The drone comes "
    "up behind the two nearest ones; the third stands further off at the right. The horses have stopped drinking and are uneasy: heads "
    "high, ears pricked toward the thicket, shifting their weight." + V2_FIN.format(audio="light wind, horses snorting, hooves on dry ground")),
 'F2_salida': (V_INI +
    "Three small horses - " + CABALLO + " - stare at a dense thicket of thorny bushes, tense. Suddenly they wheel round and bolt out of frame "
    "at full gallop, raising dust, as a predator bursts out of the thicket and charges after them: " + OSO + ". The drone swings round and "
    "drops to fly alongside the predator as it runs at a heavy, bounding gallop, close, side-on, dust and flakes of dried mud flying from "
    "its paws. Every animal's feet grip the ground: no sliding." + V2_FIN.format(audio="a sudden burst of hooves on dry ground, heavy footfalls, panting, wind")),
 'G2_persecucion': (V_INI +
    "The drone flies alongside a predator running at a heavy, bounding gallop across the cracked mud, close, side-on: " + OSO + ". Muscles and "
    "fur move, its long bushy tail streams behind, dust and dried mud fly from its paws. Then the drone lifts a little and falls behind, "
    "watching it run away across the open plain after the small horses that flee far ahead under a cloud of dust. Every animal's feet grip "
    "the ground: no sliding." + V2_FIN.format(audio="heavy footfalls, panting, distant galloping hooves, wind")),
})


# B2 v1 metió un elefante actual en primer plano a mitad del descenso: en el descenso no debe haber ningún animal cerca.
VUELO['B2_descenso_b'] = (V_INI +
    "The shot starts high above the dry orange plain, looking down at one small waterhole ringed by a few trees. The drone descends steadily "
    "toward that same waterhole in a wide, gentle curve: the plain, the dry grass and the flat-topped trees grow larger, it skims just above "
    "the treetops and levels out two metres above the cracked mud of the shore, facing the water. There is only ONE waterhole from start to "
    "end. This is a landscape shot: during the whole descent no animal is ever near the camera and nothing passes in the foreground - only "
    "ground, grass, trees and water. The only animals are the few shown in the last frame, seen small and far away at the water's edge, and "
    "they appear only in the final second, at that distance." + V2_FIN.format(audio="wind rushing softly during the descent, then water and distant birds"))


# Prueba del 8-12-2026 con el modelo nuevo del mastodonte (src/animals.js): ¿respeta la IA la anatomía si el 3D la muestra mejor?
# Fotos clave desde el fotograma 3D nítido (docs/video/pruebas/vuelo/claves/M2_*_3d.jpg). El perfil reutiliza 'K24_mastodonte'.
VUELO_FOTO['K22_bajo'] = (
    "Image 1 is a frame from a 3D previsualisation: its camera, its composition and the anatomy of its animal are right, but its surfaces "
    "are crude. Image 2 is a real photograph that shows the true look of this place and of this animal. Image 3 is a paleoart reference of "
    "the animal's anatomy. Make a real wildlife-documentary photograph of exactly the view of Image 1, shot by a small drone resting on the "
    "ground UNDER a large animal, between its two front legs, looking forward and slightly up. "
    "Keep the composition of Image 1: the two front legs frame the picture left and right as thick wrinkled columns standing on dried mud; "
    "the chest is the dark ceiling along the top; ahead, hanging down from the top centre, is the animal's lowered head seen from below and "
    "behind. Keep the anatomy of Image 1 exactly - this is " + GOMPHO + ". From this angle FOUR tusks must be countable: the two long upper "
    "tusks hanging down side by side, and between them the tip of the long lower jaw with its two short tusks; the short trunk hangs between "
    "the upper tusks, its tip with two nostrils. Do NOT draw a modern elephant: no long trunk reaching the ground, no big ears. "
    "Beyond the legs: the still water of the waterhole, the far shore with reeds and flat-topped trees, and at the right a second animal of "
    "the same kind standing at the shore. " + SIN_3D.split("Specifically: ")[1] +
    "Real wrinkled grey-brown skin with dried mud on the legs. Warm low sun, light haze. No people, no text, no watermark.")
VUELO['M2_salida'] = (
    "Real-world natural-history documentary footage filmed from a small drone flying very low. The first frame is the start of the shot and "
    "the last frame is its end: keep their photorealistic look in every frame. "
    "The drone is on the ground under a large animal, between its front legs. It flies slowly forward, out from under the chest and past the "
    "animal's lowered head, which is seen from below, very close: the two long upper tusks, the long lower jaw with its two short tusks and "
    "the short thick trunk - four tusks, never fewer. It then continues low over the still water and ends beside the second animal, which "
    "drinks at the shore, seen side-on. Both animals are " + GOMPHO + ". They are not modern elephants and they keep this anatomy in every "
    "frame. Central Spain 14 million years ago, dry savanna, warm low sun. One smooth continuous camera move, no cuts, no people, no text. "
    "The clip ends exactly on the last frame. Audio: natural ambience only - light wind, water, heavy breathing, a low rumble, distant birds. "
    "No music, no voice.")
