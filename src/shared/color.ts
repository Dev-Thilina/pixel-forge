import type { RGBA, HSV, Color } from './types';

// ─── Conversion Utilities ───
export function rgbToHsv(r: number, g: number, b: number): HSV {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (max !== min) {
    switch (max) {
      case rr: h = ((gg - bb) / d + (gg < bb ? 6 : 0)) * 60; break;
      case gg: h = ((bb - rr) / d + 2) * 60; break;
      case bb: h = ((rr - gg) / d + 4) * 60; break;
    }
  }
  return { h: Math.round(h), s: Math.round(s * 100), v: Math.round(v * 100) };
}

export function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const ss = s / 100;
  const vv = v / 100;
  const c = vv * ss;
  const hh = h / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hh >= 0 && hh < 1) { r = c; g = x; }
  else if (hh < 2) { r = x; g = c; }
  else if (hh < 3) { g = c; b = x; }
  else if (hh < 4) { g = x; b = c; }
  else if (hh < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = vv - c;
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : null;
}

export function rgbaToColor(r: number, g: number, b: number, a: number): Color {
  return {
    r, g, b, a,
    hex: rgbToHex(r, g, b),
    hsv: rgbToHsv(r, g, b),
  };
}

export function colorToRGBA(color: Color): RGBA {
  return { r: color.r, g: color.g, b: color.b, a: color.a };
}

// Re-export
export type { RGBA, HSV, Color };

// ─── Blend Functions ───
// Each blend function takes (base, blend) → result (0-255 each)
function blendChannel(base: number, blend: number, alpha: number): number {
  // Alpha-blend a single channel: result = base * (1 - alpha) + blend * alpha
  return Math.round(base * (1 - alpha / 255) + blend * (alpha / 255));
}

function blendNormal(base: number, blend: number): number {
  return blend;
}

function blendMultiply(base: number, blend: number): number {
  return Math.round((base * blend) / 255);
}

function blendScreen(base: number, blend: number): number {
  return Math.round(255 - ((255 - base) * (255 - blend)) / 255);
}

function blendOverlay(base: number, blend: number): number {
  return base < 128
    ? Math.round((2 * base * blend) / 255)
    : Math.round(255 - (2 * (255 - base) * (255 - blend)) / 255);
}

function blendDarken(base: number, blend: number): number {
  return Math.min(base, blend);
}

function blendLighten(base: number, blend: number): number {
  return Math.max(base, blend);
}

function blendColorDodge(base: number, blend: number): number {
  if (blend === 255) return 255;
  return Math.min(255, Math.round((base * 255) / (255 - blend)));
}

function blendColorBurn(base: number, blend: number): number {
  if (blend === 0) return 0;
  return Math.max(0, Math.round(255 - ((255 - base) * 255) / blend));
}

function blendDifference(base: number, blend: number): number {
  return Math.abs(base - blend);
}

function blendExclusion(base: number, blend: number): number {
  return Math.round(base + blend - (2 * base * blend) / 255);
}

type BlendFunc = (base: number, blend: number) => number;

const blendFunctions: Record<string, BlendFunc> = {
  normal: blendNormal,
  multiply: blendMultiply,
  screen: blendScreen,
  overlay: blendOverlay,
  darken: blendDarken,
  lighten: blendLighten,
  color_dodge: blendColorDodge,
  color_burn: blendColorBurn,
  difference: blendDifference,
  exclusion: blendExclusion,
};

/**
 * Blend srcPixels onto dstPixels using the given blend mode and src opacity.
 * Both arrays must be the same length.
 */
export function compositePixels(
  dstPixels: Uint8ClampedArray,
  srcPixels: Uint8ClampedArray,
  blendMode: string,
  srcOpacity: number, // 0-255
): void {
  const blendFn = blendFunctions[blendMode] ?? blendNormal;
  const len = dstPixels.length;

  for (let i = 0; i < len; i += 4) {
    const sa = Math.round((srcPixels[i + 3] * srcOpacity) / 255);
    if (sa === 0) continue;
    const da = dstPixels[i + 3];
    const outA = sa + da - Math.round((sa * da) / 255);
    if (outA === 0) continue;

    const sr = srcPixels[i];
    const sg = srcPixels[i + 1];
    const sb = srcPixels[i + 2];

    // Apply blend function to source channels (with alpha pre-multiplication wouldn't apply here)
    const br = blendFn(dstPixels[i], sr);
    const bg = blendFn(dstPixels[i + 1], sg);
    const bb = blendFn(dstPixels[i + 2], sb);

    // Alpha composite
    const fa = sa / outA;
    const fb = 1 - (sa / outA);

    dstPixels[i] = Math.round(br * fa + dstPixels[i] * fb);
    dstPixels[i + 1] = Math.round(bg * fa + dstPixels[i + 1] * fb);
    dstPixels[i + 2] = Math.round(bb * fa + dstPixels[i + 2] * fb);
    dstPixels[i + 3] = outA;
  }
}
