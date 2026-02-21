// ── K-means colour extraction ─────────────────────────────────────────

/**
 * Samples pixels from the image canvas and runs k-means clustering
 * to find the N most dominant colours.
 */
function extractColours(imgEl, k = 7) {
  const canvas = document.createElement('canvas');
  // Sample at reduced resolution for speed
  const MAX = 120;
  const scale = Math.min(MAX / imgEl.naturalWidth, MAX / imgEl.naturalHeight, 1);
  canvas.width  = Math.floor(imgEl.naturalWidth  * scale);
  canvas.height = Math.floor(imgEl.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);

  const data   = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const pixels = [];

  // Every 4th pixel to reduce computation
  for (let i = 0; i < data.length; i += 16) {
    const r = data[i], g = data[i+1], b = data[i+2], a = data[i+3];
    if (a < 128) continue; // skip transparent
    // Skip very dark and very bright to get more interesting palette
    const brightness = (r + g + b) / 3;
    if (brightness < 15 || brightness > 245) continue;
    pixels.push([r, g, b]);
  }

  if (pixels.length < k) return pixels.map(p => ({ r: p[0], g: p[1], b: p[2] }));

  return kMeans(pixels, k);
}

function kMeans(pixels, k, maxIter = 20) {
  // Initialise centroids using k-means++ for better spread
  const centroids = kMeansPlusPlus(pixels, k);
  let assignments = new Array(pixels.length).fill(0);

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;

    // Assign pixels to nearest centroid
    for (let i = 0; i < pixels.length; i++) {
      let bestDist = Infinity, bestC = 0;
      for (let c = 0; c < centroids.length; c++) {
        const d = colourDist(pixels[i], centroids[c]);
        if (d < bestDist) { bestDist = d; bestC = c; }
      }
      if (assignments[i] !== bestC) { assignments[i] = bestC; changed = true; }
    }

    if (!changed) break;

    // Recompute centroids
    for (let c = 0; c < k; c++) {
      const members = pixels.filter((_, i) => assignments[i] === c);
      if (members.length === 0) continue;
      centroids[c] = [
        Math.round(members.reduce((s, p) => s + p[0], 0) / members.length),
        Math.round(members.reduce((s, p) => s + p[1], 0) / members.length),
        Math.round(members.reduce((s, p) => s + p[2], 0) / members.length)
      ];
    }
  }

  // Count cluster sizes and sort by dominance
  const counts = new Array(k).fill(0);
  assignments.forEach(a => counts[a]++);

  return centroids
    .map((c, i) => ({ r: c[0], g: c[1], b: c[2], count: counts[i] }))
    .filter(c => c.count > 0)
    .sort((a, b) => b.count - a.count);
}

function kMeansPlusPlus(pixels, k) {
  const centroids = [pixels[Math.floor(Math.random() * pixels.length)]];
  while (centroids.length < k) {
    const dists = pixels.map(p =>
      Math.min(...centroids.map(c => colourDist(p, c)))
    );
    const total = dists.reduce((s, d) => s + d, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pixels.length; i++) {
      r -= dists[i];
      if (r <= 0) { centroids.push(pixels[i]); break; }
    }
  }
  return centroids;
}

function colourDist(a, b) {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  // Weighted Euclidean (perceptual)
  return 2 * dr*dr + 4 * dg*dg + 3 * db*db;
}

// ── Colour conversion helpers ─────────────────────────────────────────
function rgbToHex({ r, g, b }) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

function getColourName({ r, g, b }) {
  const hsl = rgbToHsl({ r, g, b });
  const { h, s, l } = hsl;
  if (l < 12) return 'Pitch Black';
  if (l > 92) return 'Bright White';
  if (s < 12) {
    if (l < 30) return 'Charcoal';
    if (l < 55) return 'Slate Grey';
    return 'Silver';
  }
  if (h < 15 || h >= 345) return l < 40 ? 'Deep Crimson' : s > 60 ? 'Vivid Red' : 'Rose';
  if (h < 30) return l < 40 ? 'Burnt Sienna' : 'Warm Orange';
  if (h < 45) return l < 50 ? 'Amber' : 'Golden Yellow';
  if (h < 70) return l < 50 ? 'Olive' : 'Lemon';
  if (h < 150) return l < 35 ? 'Forest Green' : s > 50 ? 'Emerald' : 'Sage';
  if (h < 185) return l < 40 ? 'Deep Teal' : 'Aquamarine';
  if (h < 220) return l < 40 ? 'Steel Blue' : 'Sky Blue';
  if (h < 260) return l < 40 ? 'Navy' : 'Cornflower Blue';
  if (h < 290) return l < 40 ? 'Indigo' : 'Violet';
  if (h < 320) return s > 50 ? 'Fuchsia' : 'Mauve';
  return 'Dusty Pink';
}

// ── Palette blob positions on the wooden palette SVG ─────────────────
// These are % positions within the palette SVG bounding box
const BLOB_POSITIONS = [
  { cx: 42, cy: 22, r: 9 },
  { cx: 65, cy: 30, r: 8 },
  { cx: 75, cy: 52, r: 9 },
  { cx: 60, cy: 68, r: 8 },
  { cx: 38, cy: 72, r: 9 },
  { cx: 22, cy: 55, r: 8 },
  { cx: 20, cy: 32, r: 7 },
];

// ── State ─────────────────────────────────────────────────────────────
let extractedColours = [];
let selectedColourIdx = -1;

// ── DOM ───────────────────────────────────────────────────────────────
const fileInput      = document.getElementById('fileInput');
const uploadedImage  = document.getElementById('uploadedImage');
const uploadPrompt   = document.getElementById('uploadPrompt');
const loadingOverlay = document.getElementById('loadingOverlay');
const canvasFrame    = document.getElementById('canvasFrame');
const paletteWrap    = document.getElementById('paletteWrap');
const paletteBlobsEl = document.getElementById('paletteBlobs');
const colorDetails   = document.getElementById('colorDetails');
const resetBtn       = document.getElementById('resetBtn');
const exportBar      = document.getElementById('exportBar');
const toast          = document.getElementById('toast');
const swatchLarge    = document.getElementById('swatchLarge');
const detailName     = document.getElementById('detailName');
const detailHex      = document.getElementById('detailHex');
const detailRgb      = document.getElementById('detailRgb');
const detailHsl      = document.getElementById('detailHsl');

// ── Upload trigger ────────────────────────────────────────────────────
canvasFrame.addEventListener('click', (e) => {
  if (e.target === resetBtn || resetBtn.contains(e.target)) return;
  if (extractedColours.length > 0) return; // already has image
  fileInput.click();
});

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { showToast('Please upload an image file'); return; }
  loadImage(file);
});

// Drag and drop onto canvas
canvasFrame.addEventListener('dragover', (e) => {
  e.preventDefault();
  canvasFrame.style.opacity = '0.85';
});
canvasFrame.addEventListener('dragleave', () => { canvasFrame.style.opacity = '1'; });
canvasFrame.addEventListener('drop', (e) => {
  e.preventDefault();
  canvasFrame.style.opacity = '1';
  if (extractedColours.length > 0) return;
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) loadImage(file);
});

function loadImage(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    showLoading();
    const img = new Image();
    img.onload = () => {
      // Short delay so loading animation plays visibly
      setTimeout(() => {
        uploadedImage.src = img.src;
        uploadedImage.style.display = 'block';
        uploadPrompt.style.opacity = '0';
        uploadPrompt.style.pointerEvents = 'none';

        // Run extraction
        const colours = extractColours(img, 7);
        extractedColours = colours;
        hideLoading();
        renderPalette(colours);
        resetBtn.classList.add('visible');
        exportBar.classList.add('visible');
      }, 1600);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// ── Loading state ─────────────────────────────────────────────────────
function showLoading() {
  loadingOverlay.classList.add('active');
  uploadPrompt.style.opacity = '0';
}

function hideLoading() {
  loadingOverlay.classList.remove('active');
}

// ── Render palette blobs ──────────────────────────────────────────────
function renderPalette(colours) {
  paletteBlobsEl.innerHTML = '';
  paletteWrap.classList.add('visible');

  // Up to 7 colours fill the 3×3 grid (slot 0 top-left is the thumb-hole area — skip it)
  // We place blobs into the 8 remaining slots: indices 1-8 in reading order
  const MAX_BLOBS = 7;

  colours.slice(0, MAX_BLOBS).forEach((col, i) => {
    const hex = rgbToHex(col);
    const blob = document.createElement('div');
    blob.className = 'color-blob';
    blob.dataset.hex = hex;
    blob.dataset.idx = i;
    blob.style.background = hex;

    // First slot (top-left) is occupied by the thumb hole in the SVG,
    // so push the first blob to grid position 2 by inserting an empty spacer at i=0
    if (i === 0) {
      const spacer = document.createElement('div');
      spacer.style.pointerEvents = 'none';
      paletteBlobsEl.appendChild(spacer);
    }

    blob.addEventListener('click', () => selectColour(i));
    paletteBlobsEl.appendChild(blob);

    setTimeout(() => blob.classList.add('visible'), i * 120 + 200);
  });
}

// ── Select a colour ───────────────────────────────────────────────────
function selectColour(idx) {
  selectedColourIdx = idx;
  const col = extractedColours[idx];
  const hex = rgbToHex(col);
  const hsl = rgbToHsl(col);
  const name = getColourName(col);

  swatchLarge.style.background = hex;
  detailName.textContent       = name;
  detailHex.textContent        = hex;
  detailRgb.textContent        = `rgb(${col.r}, ${col.g}, ${col.b})`;
  detailHsl.textContent        = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

  colorDetails.classList.add('visible');
  colorDetails.style.display = 'block';
  // Trigger transition
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      colorDetails.style.opacity = '1';
      colorDetails.style.transform = 'translateY(0)';
    });
  });
}

// ── Copy colour values ────────────────────────────────────────────────
function copyValue(el) {
  navigator.clipboard.writeText(el.textContent).then(() => {
    el.classList.add('copied');
    el.textContent = 'copied!';
    setTimeout(() => {
      el.classList.remove('copied');
      el.textContent = el.dataset.original || el.textContent;
    }, 1200);
    showToast('Copied to clipboard');
  });
}

document.querySelectorAll('.color-value-text').forEach(el => {
  el.dataset.original = el.textContent;
  el.addEventListener('click', () => copyValue(el));
});

// ── Export: CSS variables ─────────────────────────────────────────────
function exportCSS() {
  if (!extractedColours.length) return;
  const vars = extractedColours.map((c, i) => {
    const hex  = rgbToHex(c);
    const name = getColourName(c).toLowerCase().replace(/\s+/g, '-');
    return `  --color-${i+1}-${name}: ${hex};`;
  }).join('\n');
  const css = `:root {\n${vars}\n}`;
  downloadText(css, 'palette.css', 'text/css');
  showToast('CSS variables downloaded');
}
window.exportCSS = exportCSS;

// ── Export: swatch image ──────────────────────────────────────────────
function exportSwatch() {
  if (!extractedColours.length) return;
  const W = 700, swH = 120, labH = 50;
  const H = swH + labH;
  const sw = W / extractedColours.length;

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#fdf6ec';
  ctx.fillRect(0, 0, W, H);

  extractedColours.forEach((col, i) => {
    const hex = rgbToHex(col);
    ctx.fillStyle = hex;
    ctx.fillRect(i * sw, 0, sw, swH);

    ctx.fillStyle = '#2c1a0e';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(hex, i * sw + sw / 2, swH + 18);
    ctx.font = '10px sans-serif';
    ctx.fillText(getColourName(col), i * sw + sw / 2, swH + 34);
  });

  canvas.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const a   = document.createElement('a');
    a.href     = url;
    a.download = 'palette-swatch.png';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Swatch image downloaded');
  });
}
window.exportSwatch = exportSwatch;

// ── Export: JSON ──────────────────────────────────────────────────────
function exportJSON() {
  if (!extractedColours.length) return;
  const data = extractedColours.map((col, i) => ({
    index: i + 1,
    name:  getColourName(col),
    hex:   rgbToHex(col),
    rgb:   { r: col.r, g: col.g, b: col.b },
    hsl:   rgbToHsl(col)
  }));
  downloadText(JSON.stringify({ palette: data }, null, 2), 'palette.json', 'application/json');
  showToast('JSON downloaded');
}
window.exportJSON = exportJSON;

function downloadText(text, filename, type) {
  const blob = new Blob([text], { type });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── Reset ─────────────────────────────────────────────────────────────
function resetCanvas() {
  extractedColours   = [];
  selectedColourIdx  = -1;
  uploadedImage.src  = '';
  uploadedImage.style.display = 'none';
  uploadPrompt.style.opacity  = '1';
  uploadPrompt.style.pointerEvents = 'auto';
  paletteBlobsEl.innerHTML = '';
  paletteWrap.classList.remove('visible');
  colorDetails.classList.remove('visible');
  colorDetails.style.display  = 'none';
  exportBar.classList.remove('visible');
  resetBtn.classList.remove('visible');
  fileInput.value = '';
}
window.resetCanvas = resetCanvas;

// ── Toast ─────────────────────────────────────────────────────────────
let toastTimeout;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2200);
}