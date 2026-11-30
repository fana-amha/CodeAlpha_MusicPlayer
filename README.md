# Sonora — JavaScript Music Player

A modern, responsive web music player built with **HTML5**, **CSS3**, and **Vanilla JavaScript**.

## Features

- **Core Playback Controls**: Play, Pause, Next Track, and Previous Track via HTML5 `<audio>`.
- **Track Metadata Display**: Shows active song title, artist, genre badge, dynamic album artwork with spinning vinyl animation, and formatted duration (`currentTime / totalDuration`).
- **Interactive Progress Bar**: Real-time playback progress with click-and-drag scrubbing, hover timestamp tooltip, and keyboard seeking (`←` / `→`).
- **Volume Control**: Custom volume slider with percentage readout, dynamic speaker icons, and one-click Mute/Unmute (`M`).
- **Playlist Management (Bonus)**:
  - Interactive track queue with animated equalizer bars on the active track.
  - Real-time search/filter by title, artist, or genre.
  - **Add Audio** button to load local `.mp3`, `.wav`, or `.ogg` files directly from your device.
- **Autoplay, Shuffle & Repeat (Bonus)**:
  - **Autoplay** toggle to automatically advance to the next track when a song finishes.
  - **Shuffle** mode and **Repeat** cycling (`Off` → `Repeat All` → `Repeat One`).
- **Live Frequency Visualizer**: Web Audio API canvas visualizer (with smooth fallback for `file://` origins).
- **Keyboard Shortcuts**: `Space` (Play/Pause), `←`/`→` (Seek 5s), `↑`/`↓` (Volume), `N`/`P` (Next/Prev), `M` (Mute), `S` (Shuffle).

## Project Structure

```text
CodeAlpha_MusicPlayer/
├── index.html              # Semantic player & playlist markup
├── css/
│   └── styles.css          # Glassmorphic dark studio theme & animations
├── js/
│   └── app.js              # Audio engine, visualizer, playlist & state logic
├── assets/
│   ├── audio/              # Sample WAV audio tracks
│   └── covers/             # Custom SVG album artwork
└── scripts/
    └── generate_audio.py   # Generator script for bundled sample tracks
```

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/fana-amha/CodeAlpha_MusicPlayer.git
   cd CodeAlpha_MusicPlayer
   ```
2. Open `index.html` directly in your browser, or serve it locally:
   ```bash
   python -m http.server 8080
   ```
   Then visit `http://localhost:8080`.
