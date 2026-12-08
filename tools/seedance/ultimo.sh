#!/bin/bash
# Último fotograma de un clip (para encadenarlo como primero del siguiente). Uso: bash tools/seedance/ultimo.sh <clip.mp4> <salida.png>
n=$(ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 "$1")
ffmpeg -nostdin -loglevel error -y -i "$1" -vf "select=eq(n\,$((n-1)))" -frames:v 1 "$2" && echo "fotograma $n -> $2"
