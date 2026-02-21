# 🎨 Palette — Colour Extractor

An art-room-themed colour palette extractor. Upload an image by clicking the blank canvas on the easel, watch a paintbrush animate across it while colours are extracted, then explore your palette as paint blobs on a wooden palette. Click any blob for HEX, RGB, and HSL values, and export the palette as CSS variables or a swatch PNG.

[TRY IT YOURSELF!](https://yanisa-palette.netlify.app)

![Palette Colour Extractor](demo-screenshot.png)

## 🌟 Features

### Core Functionality
- **K-Means Colour Extraction** — Samples pixel data from the uploaded image via the Canvas API and runs a k-means++ clustering algorithm entirely in the browser to find the 7 most dominant colours. No API, no server, no upload
- **Rectangular Wooden Palette** — Extracted colours appear one by one as paint blobs arranged in a 3×3 CSS grid on a wooden palette SVG, with the top-left cell reserved for the thumb hole. Blobs always stay contained within the palette at every screen size
- **Colour Detail Panel** — Click any blob to see its name, HEX, RGB, and HSL values in a side panel. All values are click-to-copy
- **Perceptual Colour Naming** — Each colour is assigned a descriptive name (e.g. "Burnt Sienna", "Dusty Pink", "Forest Green") derived from its HSL hue, saturation, and lightness
- **Export: CSS Variables** — Downloads a `.css` file with all palette colours as named CSS custom properties, ready to paste into any project
- **Export: Swatch PNG** — Renders a labelled colour swatch strip as a downloadable PNG image with each hex code and colour name
- **Drag & Drop** — Images can be dragged directly onto the canvas as well as clicked to upload

### Design Features
- **Art room setting** — The entire page is an illustrated studio: linen-textured wall, golden window light, wood-plank floor, a shelf with labelled paint jars, scattered brushes, a water cup with a soaking brush, and paint tubes — all built in CSS and inline SVG with no image assets
- **A-frame easel** — The canvas sits on a hand-drawn SVG easel with two wide-splayed front legs, a centre back leg, a cross brace with knob joints, a canvas shelf at the top, and a double-rail tray at the bottom. Easel legs are always visible at all viewport sizes via `overflow-y: visible` on the room container
- **Rectangular wooden palette SVG** — Rounded rectangle with wood grain lines, a top highlight, and a thumb hole in the top-left corner. Colour blobs sit in a CSS grid on top, sized at 70% of each cell with `margin: auto` so they're always contained
- **Paintbrush loading animation** — While colours are extracted, three SVG brush strokes (burnt sienna, viridian, crimson) sweep across the canvas using `stroke-dashoffset` animation in sequence
- **Staggered blob reveal** — Paint blobs spring in one by one with a bounce scale effect, each delayed by 120ms
- **Fully responsive** — Four breakpoints (desktop, tablet, small tablet/landscape, phone portrait) with art supplies scaling down or hiding gracefully at each size

## 🛠️ Tech Stack
- **HTML5 / CSS3 / Vanilla JavaScript** — No frameworks, no build step, no dependencies
- **Canvas API** — Pixel sampling from uploaded images at reduced resolution for performance
- **SVG** — Easel structure, wooden palette shape, wood grain lines, paintbrush stroke animation — all inline in HTML
- **File API + FileReader** — Image loading from file input and drag-and-drop events
- **Clipboard API** — Click-to-copy colour values
- **Google Fonts** — Playfair Display (display/italic) + Lato (body)

## 🚀 Deployment

Deployed on Netlify. See it [here](https://yanisa-palette.netlify.app).

No build step or server required — open `index.html` directly in a browser. All colour extraction runs locally; no image data is sent anywhere.

## 📁 File Structure

```
/
├── index.html    # Markup: room scene, easel SVG, palette SVG, colour detail panel
├── palette.css     # All styles: room layout, art supplies, animations, 4-breakpoint responsive
└── palette.js      # All logic: k-means extraction, colour naming, export, UI state
```

## 🔬 Colour Extraction Algorithm

All extraction logic lives in `palette.js`. The process runs in three stages:

### 1. Pixel Sampling

```js
function extractColours(imgEl, k = 7) {
  const MAX = 120;
  const scale = Math.min(MAX / imgEl.naturalWidth, MAX / imgEl.naturalHeight, 1);
  canvas.width  = Math.floor(imgEl.naturalWidth  * scale);
  canvas.height = Math.floor(imgEl.naturalHeight * scale);
  ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(...).data;
  // Sample every 4th pixel; skip near-black, near-white, transparent
}
```

The image is scaled down to a maximum of 120px on its longest edge before sampling. Every 4th pixel is read (reducing computation by 16×). Near-black (brightness < 15) and near-white (brightness > 245) pixels are excluded to keep the palette visually interesting. Transparent pixels are also filtered out.

### 2. K-Means++ Clustering

```js
function kMeans(pixels, k, maxIter = 20) {
  const centroids = kMeansPlusPlus(pixels, k);
  // Assign → recompute → repeat until stable or maxIter
}

function kMeansPlusPlus(pixels, k) {
  // Initialise centroids with probability proportional to distance
  // from already-chosen centroids — avoids poor random starts
}
```

Standard k-means is sensitive to initialisation. K-means++ picks initial centroids with probability proportional to their squared distance from already-chosen ones, spreading them across the colour space for more reliable results. The algorithm runs for a maximum of 20 iterations or until no pixel changes cluster.

### 3. Perceptual Distance

```js
function colourDist(a, b) {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return 2 * dr*dr + 4 * dg*dg + 3 * db*db;
}
```

A weighted formula that emphasises green channels most heavily (matching human eye sensitivity), then red, then blue — producing perceptually more accurate cluster boundaries than plain Euclidean distance.

### 4. Colour Naming

Each extracted colour is converted from RGB → HSL, then mapped to a descriptive name based on hue angle, saturation, and lightness:

| Hue Range | Low Saturation | Mid Lightness | High Saturation |
|-----------|---------------|---------------|-----------------|
| 0–14 / 345+ | — | Rose | Vivid Red |
| 15–29 | — | Warm Orange | Burnt Sienna |
| 30–44 | — | Amber | Golden Yellow |
| 45–69 | Olive | — | Lemon |
| 70–149 | Sage | — | Emerald / Forest Green |
| 150–184 | — | Aquamarine | Deep Teal |
| 185–219 | Steel Blue | Sky Blue | — |
| 220–259 | Navy | Cornflower Blue | — |
| 260–289 | Indigo | Violet | — |
| 290–319 | Mauve | — | Fuchsia |

Very low lightness → "Pitch Black" / "Charcoal". Very high lightness → "Bright White" / "Silver". Low saturation across all hues → grey family.

## 🎨 Palette Layout

The wooden palette is a rounded rectangle SVG with a thumb hole in the top-left corner. Colour blobs sit on top in a **CSS 3×3 grid**. The first grid cell is a transparent spacer to clear the thumb hole, and the remaining 8 slots hold up to 7 blobs. Each blob is sized at 70% of its cell width with `margin: auto`, keeping them round and neatly contained at any palette size.

```
┌──────────────────────────┐
│ [hole] [●]   [●]         │
│ [●]    [●]   [●]         │
│ [●]    [●]               │
└──────────────────────────┘
```

## 🖼️ Easel

The easel SVG features two wide-splayed front legs (12px stroke), one back leg (10px) down the centre, a horizontal cross brace with rounded knob joints, a canvas shelf at the top, and a double-rail tray at the bottom. The SVG is `position: absolute` below the canvas frame. The room uses `overflow-x: hidden; overflow-y: visible` so the legs extend past the bottom of the scene without being clipped on any screen size.

## 🎬 Paintbrush Loading Animation

While colour extraction runs (minimum 1.6s display), three SVG paths animate across the canvas using `stroke-dasharray` / `stroke-dashoffset`:

```css
.brush-stroke-path {
  stroke-dasharray: 300;
  stroke-dashoffset: 300;
  animation: brushDraw 1.8s ease-in-out infinite;
}

@keyframes brushDraw {
  0%   { stroke-dashoffset: 300; opacity: 0; }
  10%  { opacity: 0.7; }
  60%  { stroke-dashoffset: 0; }
  85%  { opacity: 0; }
  100% { stroke-dashoffset: 300; }
}
```

Each stroke is a different colour (burnt sienna, viridian, crimson) with a staggered `animation-delay`, creating the illusion of three successive brushstrokes.

## 📤 Export Formats

| Format | File | Contents |
|--------|------|----------|
| CSS Variables | `palette.css` | `:root { --color-1-forest-green: #3D8F68; ... }` |
| Swatch PNG | `palette-swatch.png` | 700×170px labelled colour strip with HEX and name |

## 📱 Responsive Breakpoints

| Breakpoint | Layout | Changes |
|------------|--------|---------|
| Desktop (> 1024px) | Palette left, easel right, side by side | Full room, all art supplies visible |
| Tablet (768–1024px) | Same layout, smaller sizes | Canvas and palette shrink via `clamp()` |
| Small tablet / landscape (480–768px) | Palette stacks above easel | Colour panel moves to top-right, export bar pins to bottom |
| Phone portrait (≤ 480px) | Single column | Brushes, water cup, tubes hidden; canvas fills most of width |
| Very small (≤ 360px) | Single column | Shelf also hidden |

## 📱 Usage

1. **Click the blank canvas** on the easel (or drag and drop an image onto it)
2. **Watch the paintbrush** animate while colours are extracted
3. **See your palette** appear as blobs on the wooden palette to the left of the easel
4. **Click any blob** to see its full colour values in the detail panel
5. **Click any value** (HEX, RGB, HSL) to copy it to your clipboard
6. **Export** using the buttons — CSS variables or labelled swatch PNG
7. **Click ✕** on the canvas to clear and start again

## 👩‍💻 Author

**Yanisa Srisa-ard**
- Portfolio: [yanisa.netlify.app](https://yanisa.netlify.app)
- GitHub: [@yanisasri](https://github.com/yanisasri)
- LinkedIn: [linkedin.com/in/yanisa](https://linkedin.com/in/yanisa)

## 🙏 Acknowledgments

- Colour extraction inspired by classic k-means image quantisation techniques
- Perceptual colour distance weighting based on ITU-R BT.601 luminance coefficients
- Designed for anyone who has ever looked at a photo and thought *what is that colour called?*