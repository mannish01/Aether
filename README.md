# Aether — AI Documentary Studio

> **Write the story. Get the documentary.**

Aether is a local-first, BYO-key documentary studio that turns any script and voice-over into a styled, shot-by-shot film with archival photography, animated maps, Ken Burns motion, and targeted single-shot editing.

## What's Included (Phase 1 Studio)
- **Script & Voice-over Input:** Paste a script and optionally upload an `.mp3` / `.wav` voice-over to drive shot timing.
- **Swappable AI Storyboard Engine (BYO Key):** Works out of the box with a zero-key **Local Smart Planner**, or plug in your own **Groq** or **Gemini** API key (kept strictly in `localStorage`).
- **Real Archival Media Fetcher:** Pulls public-domain / CC photos directly from **Wikimedia Commons** with automatic attribution exported to `credits.txt`.
- **Built-in Animated Maps:** Deterministic SVG cartography with coordinates, pulsing pin drops, and curved route arcs between locations.
- **Style Presets:** Switch instantly between **True Crime** and **Map Wars**.
- **Interactive Shot Inspector & Undo:** Click any shot, type a prompt (e.g. *"show on map of Berlin"*, *"zoom out"*, *"Louvre interior"*) to edit **only that shot**, replace with local images, and use `Ctrl+Z` / `Ctrl+Y` undo/redo.
- **Exports:** Download `credits.txt` and `project.json` storyboard manifests.

## Local Development

```bash
npm install
npm run dev
```

## Roadmap
- **Phase 2:** FFmpeg / Remotion local 1080p MP4 render + WhisperX word-level forced alignment + auto-ducked background music & SFX.
- **Phase 3:** AI script writer, thumbnail generator, Hindi/Hinglish support, and Tauri desktop packaging.
