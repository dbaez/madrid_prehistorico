#!/bin/bash
# Montaje v3 (7 dic 2026): pieza con cortes, hecha solo con material ya generado. No llama a ninguna API.
# Cada línea: clip | primer fotograma | último fotograma (exclusivo) | nota
# Se recorta cada clip a su parte buena: antes de la segunda charca, antes de las defensas vistas desde abajo,
# sin la salida del perro-oso (que salía como oso) y sin el arranque parado de la persecución.
set -e
P="$(cd "$(dirname "$0")/../.." && pwd)/docs/video/pruebas"
sal="${1:-$P/madrid_14ma_montaje_v3.mp4}"
tmp=$(mktemp -d); n=0; : > "$tmp/l.txt"
while IFS='|' read -r f a b nota; do
  [ -z "$f" ] && continue
  n=$((n+1))
  ta=$(python3 -c "print($a/24)"); tb=$(python3 -c "print($b/24)"); d=$(python3 -c "print(($b-$a)/24)"); fo=$(python3 -c "print(max(0,($b-$a)/24-0.1))")
  ffmpeg -nostdin -loglevel error -y -i "$P/$f" \
    -vf "trim=start_frame=$a:end_frame=$b,setpts=PTS-STARTPTS,fps=24,scale=864:496,setsar=1" \
    -af "atrim=start=$ta:end=$tb,asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:st=0:d=0.08,afade=t=out:st=$fo:d=0.1" -ac 2 \
    -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 160k -t $d "$tmp/$n.mp4"
  echo "file '$tmp/$n.mp4'" >> "$tmp/l.txt"
  echo "$n  $f  $a-$b  ${d}s  $nota"
done <<'LISTA'
vuelo_A2_viaje_video_v1.mp4|0|193|viaje atrás
vuelo_B2_descenso_video_v1.mp4|1|93|descenso, hasta antes de la segunda charca
vuelo_C2_mastodonte_video_v1.mp4|4|52|por detrás y entre las patas, antes de ver las defensas
03_mastodontes_video_v2.mp4|0|121|mastodontes de perfil, cuatro defensas (plano fijo de la primera tanda)
vuelo_D2_rinoceronte_video_v1.mp4|56|97|llegada al rinoceronte
vuelo_E2_caballos_video_v1.mp4|1|29|paso junto al rinoceronte
vuelo_E2_caballos_video_v1.mp4|116|169|caballos de espaldas, inquietos
vuelo_F2_salida_video_v1.mp4|1|44|los caballos huyen (se corta antes de que salga el perro-oso)
vuelo_G2_persecucion_video_v1.mp4|12|121|perro-oso a la carrera, ya lanzado
vuelo_G_subida_video_v1.mp4|1|82|subida, antes de que aparezcan las charcas redondas
LISTA
ffmpeg -nostdin -loglevel error -y -f concat -safe 0 -i "$tmp/l.txt" -c copy "$tmp/todo.mp4"
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/todo.mp4")
ini=$(python3 -c "print(max(0, $d - 1.8))")
ffmpeg -nostdin -loglevel error -y -i "$tmp/todo.mp4" -vf "fade=t=out:st=$ini:d=1.8" -af "afade=t=out:st=$ini:d=1.8" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$sal"
echo "montado $sal ($d s)"
