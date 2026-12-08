#!/bin/bash
# Une los planos disponibles en un solo vídeo. Uso: bash tools/seedance/montar.sh [salida.mp4]
cd "$(dirname "$0")/../../docs/video/pruebas" || exit 1
SAL="${1:-madrid_14ma_prueba_v1.mp4}"
PLANOS="01_transicion_video_v1 02_charca_general_video_v1 03_mastodontes_video_v2 04_rinoceronte_video_v1 05_caballos_video_v1 06_perro_oso_video_v1"
ENT=(); F=""; N=0
for p in $PLANOS; do
  [ -e "$p.mp4" ] || { echo "falta $p, se omite"; continue; }
  ENT+=(-i "$p.mp4"); F="$F[$N:v][$N:a]"; N=$((N+1))
done
ffmpeg -v error -y "${ENT[@]}" -filter_complex "${F}concat=n=$N:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$SAL" \
  && echo "montado $SAL ($N planos, $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$SAL") s)"
