// Works out a very light background colour from a school's logo, so the
// app's background can carry a hint of the school's own colour. A logo with
// no colour to speak of (black, white, greys) gives none, and the background
// stays as it is.

// How light the background is: light enough that the page still reads as
// white space and text on it keeps its contrast.
const TINT_LIGHTNESS = 97;
// Never more vivid than this, however vivid the logo.
const MAX_TINT_SATURATION = 70;

// A pixel counts as coloured when it is not a grey, and neither near-white
// nor near-black.
const MIN_SATURATION = 0.25;
const MIN_LIGHTNESS = 0.12;
const MAX_LIGHTNESS = 0.92;
// Below this the pixel is see-through and is not part of the logo.
const MIN_ALPHA = 128;
// The share of the logo that must be coloured for the logo to "have a colour".
const MIN_COLOURED_SHARE = 0.03;
// Hues are gathered ten degrees at a time to find the commonest one.
const BUCKET_DEGREES = 10;

interface Hsl {
  h: number;
  s: number;
  l: number;
}

function toHsl(r: number, g: number, b: number): Hsl {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

// The tint for an image given as RGBA values, four numbers a pixel; null when
// the image has no colour to take.
export function tintFromPixels(pixels: ArrayLike<number>): string | null {
  const buckets = Array.from({ length: 360 / BUCKET_DEGREES }, () => ({ weight: 0, x: 0, y: 0, s: 0, count: 0 }));
  let opaque = 0;
  let coloured = 0;

  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < MIN_ALPHA) continue;
    opaque++;
    const { h, s, l } = toHsl(pixels[i], pixels[i + 1], pixels[i + 2]);
    if (s < MIN_SATURATION || l < MIN_LIGHTNESS || l > MAX_LIGHTNESS) continue;
    coloured++;
    const bucket = buckets[Math.floor(h / BUCKET_DEGREES) % buckets.length];
    // A hue is an angle, so it is averaged as a direction.
    const angle = (h * Math.PI) / 180;
    bucket.weight += s;
    bucket.x += Math.cos(angle) * s;
    bucket.y += Math.sin(angle) * s;
    bucket.s += s;
    bucket.count++;
  }

  if (opaque === 0 || coloured / opaque < MIN_COLOURED_SHARE) return null;

  const main = buckets.reduce((best, bucket) => (bucket.weight > best.weight ? bucket : best));
  const hue = Math.round(((Math.atan2(main.y, main.x) * 180) / Math.PI + 360) % 360);
  const saturation = Math.min(MAX_TINT_SATURATION, Math.round((main.s / main.count) * 100));
  return `hsl(${hue}, ${saturation}%, ${TINT_LIGHTNESS}%)`;
}

// The logo is read at this size at most: plenty to find its colour.
const SAMPLE_SIZE = 64;

// The tint for a logo given as an image address or as the image itself. Null
// when it has no colour, will not load, or comes from a site that does not
// let its pixels be read.
export function logoTint(logoUrl: string): Promise<string | null> {
  return new Promise(resolve => {
    if (!logoUrl) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const scale = Math.min(1, SAMPLE_SIZE / Math.max(img.naturalWidth, img.naturalHeight, 1));
        const width = Math.max(1, Math.round(img.naturalWidth * scale));
        const height = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) return resolve(null);
        context.drawImage(img, 0, 0, width, height);
        resolve(tintFromPixels(context.getImageData(0, 0, width, height).data));
      } catch {
        resolve(null);
      }
    };
    img.src = logoUrl;
  });
}
