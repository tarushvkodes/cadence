#!/bin/sh
# Turns each presenter's raw recording (public/pres/raw/<id>.src, gitignored) into the clip the
# presentation plays: their face cam cut out of the screen share, 30 fps, and the voice cleaned and
# set to -16 LUFS so five different microphones sit at one level.
set -e
cd "$(dirname "$0")/../public/pres"
crop() {
  case "$1" in
    ingrid|paetyn) echo "crop=244:244:1622:782,scale=488:488:flags=lanczos" ;;
    vincent) echo "crop=236:156:1158:632,scale=472:312:flags=lanczos" ;;
    *) echo "null" ;;
  esac
}
# Vincent's room hums at about 100 Hz with a harmonic near 213 Hz; narrow notches take it out.
hum() {
  case "$1" in
    vincent) echo ",equalizer=f=97:t=h:w=8:g=-18,equalizer=f=103.5:t=h:w=8:g=-18,equalizer=f=136:t=h:w=8:g=-10,equalizer=f=213:t=h:w=10:g=-14" ;;
  esac
}
# Tarushv's take sits in a room with loud broadband rumble; DeepFilterNet takes it down by at most
# this many dB, since full removal smears consonants.
denoise() {
  case "$1" in
    tarushv) echo 18 ;;
  esac
}
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
for id in ${@:-tarushv ingrid paetyn vincent zykira}; do
  AF="highpass=f=80$(hum $id),afftdn=nr=10:nf=-45"
  AIN=raw/$id.src
  if [ -n "$(denoise $id)" ]; then
    ffmpeg -v error -y -i raw/$id.src -map 0:a:0 -ar 48000 -ac 1 "$TMP/$id.wav"
    uvx -q --python 3.11 --from deepfilternet --with 'torch<2.6' --with 'torchaudio<2.6' --with soundfile \
      deepFilter "$TMP/$id.wav" -a "$(denoise $id)" -o "$TMP" >/dev/null 2>&1
    AIN="$TMP/${id}_DeepFilterNet3.wav"
  fi
  M=$(ffmpeg -hide_banner -i "$AIN" -map 0:a:0 -af "$AF,loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
  v() { echo "$M" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }
  LN="loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true"
  ffmpeg -v error -y -i raw/$id.src -i "$AIN" -map 0:v:0 -map 1:a:0 -vf "$(crop $id),fps=30,format=yuv420p" \
    -c:v libx264 -crf 17 -preset medium -g 30 -af "$AF,$LN,aresample=48000" -ac 2 -c:a aac -b:a 192k -movflags +faststart $id.mp4
  # loudnorm plays safe on peaky speech and can land a dB or two short; trim to -16 within the peak limit.
  F=$(ffmpeg -hide_banner -i $id.mp4 -map 0:a:0 -af "loudnorm=I=-16:TP=-1.5:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
  G=$(echo "$F" | awk -F'"' '/input_i/{i=$4} /input_tp/{t=$4} END{g=-16-i; if (t+g>-1.5) g=-1.5-t; printf "%.2f", g}')
  if awk "BEGIN{exit !($G > 0.3)}"; then
    ffmpeg -v error -y -i $id.mp4 -map 0 -c:v copy -af "volume=${G}dB" -c:a aac -b:a 192k -movflags +faststart "$TMP/$id.mp4" && mv "$TMP/$id.mp4" $id.mp4
  fi
  echo "$id done (trim ${G} dB)"
done
