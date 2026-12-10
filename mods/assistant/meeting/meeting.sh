#!/bin/sh
# Meeting recording for the secretary. The engine (main.js) runs it; it prints one line of result.
#
#   meeting.sh check            what's missing (ffmpeg, whisper-cli, the model, swiftc), or "ok"
#   meeting.sh start <folder>   builds the recorder if needed and starts it in the background
#   meeting.sh stop <folder>    stops it and waits until its files are closed
#   meeting.sh transcribe <folder>
#                               mixes the two tracks, writes <folder>/transcript.txt (whisper.cpp, on
#                               this machine, Korean by default: MEETING_LANG=auto to detect), keeps the
#                               sound as <folder>/audio.m4a and removes the raw tracks
#   meeting.sh finish <folder>  stop, then transcribe; writes the result line to <folder>/status (the
#                               engine runs this in the background and reads status)
#
# The recorder (rec.swift) is built into ~/.local/state/herdr-assistant/meetrec. The model is
# ~/.local/share/whisper/ggml-large-v3-turbo-q5_0.bin unless MEETING_MODEL says otherwise.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
state="$HOME/.local/state/herdr-assistant"
bin="$state/meetrec"
model="${MEETING_MODEL:-$HOME/.local/share/whisper/ggml-large-v3-turbo-q5_0.bin}"
lang="${MEETING_LANG:-ko}"
PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

need() {
  miss=""
  command -v ffmpeg >/dev/null || miss="$miss ffmpeg"
  command -v whisper-cli >/dev/null || miss="$miss whisper-cpp"
  [ -f "$model" ] || miss="$miss model"
  [ -x "$bin" ] || command -v swiftc >/dev/null || miss="$miss swiftc"
  echo "$miss"
}

build() {
  if [ ! -x "$bin" ] || [ "$here/rec.swift" -nt "$bin" ]; then
    mkdir -p "$state"
    swiftc -O "$here/rec.swift" -o "$bin.tmp" >/dev/null 2>&1 || { echo "error: could not build the recorder"; exit 1; }
    mv "$bin.tmp" "$bin"
  fi
}

cmd="${1:-}"; dir="${2:-}"
case "$cmd" in
  check)
    m="$(need)"; [ -z "$m" ] && echo ok || echo "missing:$m" ;;
  start)
    [ -n "$dir" ] || { echo "error: no folder"; exit 2; }
    m="$(need)"; [ -z "$m" ] || { echo "missing:$m"; exit 1; }
    build
    mkdir -p "$dir"
    nohup "$bin" "$dir" >"$dir/rec.log" 2>&1 &
    echo $! >"$dir/rec.pid"
    # Wait for it to start (the first time, macOS asks for permission meanwhile).
    i=0
    while [ $i -lt 60 ]; do
      grep -q '^recording' "$dir/rec.log" 2>/dev/null && { echo ok; exit 0; }
      kill -0 "$(cat "$dir/rec.pid")" 2>/dev/null || break
      sleep 0.5; i=$((i + 1))
    done
    kill "$(cat "$dir/rec.pid")" 2>/dev/null || true
    rm -f "$dir/rec.pid"
    echo "error: $(grep '^error' "$dir/rec.log" | tail -1 | cut -c8- || true)" ;;
  stop)
    [ -f "$dir/rec.pid" ] || { echo "not recording"; exit 0; }
    pid="$(cat "$dir/rec.pid")"
    kill -INT "$pid" 2>/dev/null || true
    i=0
    while kill -0 "$pid" 2>/dev/null && [ $i -lt 40 ]; do sleep 0.25; i=$((i + 1)); done
    kill -9 "$pid" 2>/dev/null || true
    rm -f "$dir/rec.pid"
    echo ok ;;
  transcribe)
    set --
    for f in system mic; do [ -s "$dir/$f.caf" ] && set -- "$@" -i "$dir/$f.caf"; done
    [ $# -gt 0 ] || { echo "error: nothing was recorded"; exit 1; }
    if [ $# -eq 4 ]; then mix="-filter_complex amix=inputs=2:duration=longest:normalize=0"; else mix=""; fi
    # shellcheck disable=SC2086
    ffmpeg -nostdin -loglevel error -y "$@" $mix -ar 16000 -ac 1 -c:a pcm_s16le "$dir/audio.wav"
    whisper-cli -m "$model" -l "$lang" -f "$dir/audio.wav" -otxt -of "$dir/transcript" -np >/dev/null 2>"$dir/whisper.log" \
      || { echo "error: transcription failed (whisper.log)"; exit 1; }
    ffmpeg -nostdin -loglevel error -y -i "$dir/audio.wav" -c:a aac -b:a 48k "$dir/audio.m4a" && rm -f "$dir/audio.wav" "$dir/system.caf" "$dir/mic.caf"
    echo ok ;;
  finish)
    "$0" stop "$dir" >/dev/null 2>&1 || true
    out="$("$0" transcribe "$dir" 2>&1 | tail -1)" || true
    echo "${out:-error: transcription failed}" >"$dir/status" ;;
  *)
    sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
