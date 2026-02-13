# MetaExtract

A privacy-first metadata analysis and scrubbing tool that runs entirely in your browser. No uploads, no servers — your files never leave your device.

## What It Does

Every photo and video you take embeds hidden metadata: GPS coordinates, camera serial numbers, timestamps, device info, and more. MetaExtract lets you:

- **Analyze** — Scan images and videos to see all embedded metadata, with a privacy risk score highlighting the most sensitive fields (GPS, serial numbers, timestamps)
- **Sanitize** — Strip all metadata from your files using canvas redraw, producing clean copies with zero embedded data
- **Inspect** — Full-screen file inspector with map preview for GPS coordinates, grouped metadata tags, and raw JSON export
- **Download** — Download individual cleaned files or batch download as a ZIP

## Supported Formats

| Format | Analyze | Sanitize |
|--------|---------|----------|
| JPEG   | Yes     | Yes      |
| PNG    | Yes     | Yes      |
| HEIC   | Yes     | Yes (Safari native / heic-decode fallback) |
| MP4    | Yes     | Yes (via FFmpeg WASM) |
| MOV    | Yes     | Yes (via FFmpeg WASM) |

## How It Works

1. **Analysis** — Uses [ExifReader](https://github.com/niclas/exifreader) to parse EXIF, XMP, IPTC, and ICC metadata from files
2. **Sanitization** — Redraws images through an HTML Canvas, which creates a fresh image from pixel data with no metadata. Videos are processed with FFmpeg WASM using `-map_metadata -1`
3. **Risk Scoring** — Calculates a privacy risk score based on what metadata is present (GPS = 50pts, serial number = 20pts, lens model = 20pts, timestamp = 10pts)
4. **Persistence** — Optional IndexedDB storage so your session survives page reloads (toggle in the header)

Everything runs client-side. The app works offline as a PWA.

## Setup

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm (comes with Node.js)

### Install & Run

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/MetaExtract.git
cd MetaExtract

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`.

### Build for Production

```bash
npm run build
```

The built files will be in the `dist/` folder. You can serve them with any static file server, or deploy to GitHub Pages, Vercel, Netlify, etc.

### Preview Production Build

```bash
npm run preview
```

## Tech Stack

- **React 19** + TypeScript
- **Vite** — Build tool
- **Tailwind CSS v4** — Styling with custom theme tokens
- **ExifReader** — Metadata parsing
- **FFmpeg WASM** — Video metadata stripping (lazy-loaded)
- **heic-decode** — HEIC support for browsers without native decoding
- **Leaflet** — Map preview for GPS coordinates (lazy-loaded)
- **JSZip** — Batch download as ZIP
- **idb** — IndexedDB wrapper for optional session persistence
- **vite-plugin-pwa** — Offline PWA support

## Project Structure

```
src/
├── components/
│   ├── Header.tsx          # Logo, mode tabs, persist toggle
│   ├── DropZone.tsx        # File upload area
│   ├── FileCard.tsx        # File thumbnail card with risk badge
│   ├── ActionBar.tsx       # Floating action bar (clean/download)
│   ├── HackerStats.tsx     # Live stats panel (clock, counters)
│   └── InspectorModal.tsx  # Full-screen file inspector
├── utils/
│   ├── analyzer.ts         # Metadata extraction + structural tag filtering
│   ├── scrubber.ts         # Canvas redraw + FFmpeg metadata stripping
│   ├── riskCalculator.ts   # Privacy risk scoring
│   ├── heicDecoder.ts      # HEIC decoding utility
│   └── persistence.ts      # IndexedDB session storage
├── types/
│   └── metadata.ts         # TypeScript interfaces
├── App.tsx                 # Main application
└── index.css               # Theme + animations
```

## License

MIT
