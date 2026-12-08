#!/bin/bash
# Monta el vuelo completo: transición (tramo A) + tramos B..G generados, con fundido a negro al final.
# Uso: bash tools/seedance/montar_vuelo.sh <salida.mp4> <clip A> <clip B> ... (en orden)
# Cada clip encadenado empieza en el último fotograma del anterior: se le quita ese primer fotograma repetido.
# El audio de cada clip entra y sale con un fundido corto para que las uniones no den chasquidos.
set -e
sal="$1"; shift
tmp=$(mktemp -d); n=0; : > "$tmp/l.txt"
for f in "$@"; do
  n=$((n+1)); ss=0; [ $n -gt 1 ] && ss=0.041667
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  fin=$(python3 -c "print(max(0, $d - $ss - 0.15))")
  ffmpeg -nostdin -loglevel error -y -i "$f" -ss $ss -vf "fps=24,scale=864:496,setsar=1" -af "aresample=48000,afade=t=in:st=0:d=0.12,afade=t=out:st=$fin:d=0.15" -ac 2 \
         -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 160k "$tmp/$n.mp4"
  echo "file '$tmp/$n.mp4'" >> "$tmp/l.txt"
done
ffmpeg -nostdin -loglevel error -y -f concat -safe 0 -i "$tmp/l.txt" -c copy "$tmp/todo.mp4"
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/todo.mp4")
ini=$(python3 -c "print(max(0, $d - 2.0))")
ffmpeg -nostdin -loglevel error -y -i "$tmp/todo.mp4" -vf "fade=t=out:st=$ini:d=2.0" -af "afade=t=out:st=$ini:d=2.0" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$sal"
echo "montado $sal ($d s)"
