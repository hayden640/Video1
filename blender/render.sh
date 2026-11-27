#!/bin/sh
# Lantern Night world test: renders 240 frames at 1080p, then joins them into an MP4.
cd "$(dirname "$0")"
BLENDER="${1:-blender}"
"$BLENDER" -b -P scene.py -- 0:240 renders/f_#.png 128 1920 1080
"$BLENDER" -b -P encode.py -- renders lantern-night.mp4 30
echo "Done: $(pwd)/lantern-night.mp4"
