#!/bin/bash
# Download YouTube videos as MP4 (1080p max)

URLS=(
  "https://youtu.be/AO5aW01DKHo"
  "https://youtu.be/vFepZE_wrfg"
  "https://youtu.be/tDGiWn0flK8"
  "https://youtu.be/3GAxd90fEE4"
  "https://youtu.be/w9-gfaV5vlM"
  "https://youtu.be/c2C_SbZk6iI"
  "https://youtu.be/_rZAR-s4KIo"
  "https://youtu.be/xxARTGo_Oqg"
)

OUTPUT_DIR="$(dirname "$0")/../downloads"
mkdir -p "$OUTPUT_DIR"

for url in "${URLS[@]}"; do
  echo "Downloading: $url"
  python -m yt_dlp \
    -f "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]" \
    --merge-output-format mp4 \
    -o "$OUTPUT_DIR/%(title)s.%(ext)s" \
    "$url"
  echo ""
done

echo "All downloads complete!"
