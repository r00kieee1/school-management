import { describe, it, expect } from 'vitest';
import { tintFromPixels } from './logoTint';

// An image of the given [r, g, b, a?] pixels, each repeated `times`.
const image = (...runs) => runs.flatMap(([pixel, times]) => Array.from({ length: times }, () => [...pixel.slice(0, 3), pixel[3] ?? 255]).flat());

const RED = [220, 30, 30];
const GREEN = [20, 140, 60];
const ROYAL = [30, 63, 174];
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
const GREY = [128, 128, 128];
const CLEAR = [0, 0, 0, 0];

const hue = tint => Number(tint.match(/hsl\((\d+)/)[1]);

describe('tintFromPixels', () => {
  it('gives a very light tint of the logo\'s colour', () => {
    const tint = tintFromPixels(image([ROYAL, 100]));

    expect(tint).toMatch(/^hsl\(\d+, \d+%, 97%\)$/);
    expect(hue(tint)).toBeGreaterThan(215);
    expect(hue(tint)).toBeLessThan(235);
  });

  it('follows the logo: red gives a red tint, green a green one', () => {
    expect(hue(tintFromPixels(image([RED, 50])))).toBeLessThan(10);
    expect(hue(tintFromPixels(image([GREEN, 50])))).toBeGreaterThan(125);
    expect(hue(tintFromPixels(image([GREEN, 50])))).toBeLessThan(150);
  });

  it('takes the commonest colour of a logo with several', () => {
    const tint = tintFromPixels(image([GREEN, 70], [RED, 30]));

    expect(hue(tint)).toBeGreaterThan(125);
    expect(hue(tint)).toBeLessThan(150);
  });

  it('ignores the white, black and see-through parts around the colour', () => {
    const tint = tintFromPixels(image([WHITE, 400], [CLEAR, 400], [BLACK, 100], [ROYAL, 100]));

    expect(hue(tint)).toBeGreaterThan(215);
    expect(hue(tint)).toBeLessThan(235);
  });

  it('never gets more vivid than its limit', () => {
    const saturation = Number(tintFromPixels(image([[255, 0, 0], 10])).match(/, (\d+)%,/)[1]);

    expect(saturation).toBe(70);
  });

  it('keeps reds either side of 0 degrees together', () => {
    const tint = tintFromPixels(image([[220, 30, 40], 50], [[220, 40, 30], 50]));

    expect(hue(tint) < 10 || hue(tint) > 350).toBe(true);
  });

  it('gives nothing for a logo with no colour', () => {
    expect(tintFromPixels(image([BLACK, 50], [WHITE, 50]))).toBeNull();
    expect(tintFromPixels(image([GREY, 100]))).toBeNull();
    expect(tintFromPixels(image([[40, 42, 45], 100]))).toBeNull();
  });

  it('gives nothing when the colour is only a speck', () => {
    expect(tintFromPixels(image([BLACK, 990], [RED, 10]))).toBeNull();
  });

  it('gives nothing for an empty or fully see-through image', () => {
    expect(tintFromPixels([])).toBeNull();
    expect(tintFromPixels(image([CLEAR, 100]))).toBeNull();
  });
});
