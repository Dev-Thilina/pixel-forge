import type { Project, Layer, RGBA, PixelData } from '@shared/types';
import { createPixelData, PROJECT_FILE_VERSION } from '@shared/types';
import type { RenderingEngine } from './RenderingEngine';

/**
 * PixelForge Project File Format (.pixelforge)
 *
 * Binary format:
 * - 4 bytes: magic number "PF" + version (0x00, 0x01)
 * - 4 bytes: canvas width (Uint32)
 * - 4 bytes: canvas height (Uint32)
 * - 4 bytes: layer count (Uint32)
 * - For each layer:
 *   - 4 bytes: name length (Uint32)
 *   - N bytes: name (UTF-8)
 *   - 4 bytes: opacity (Uint32)
 *   - 1 byte: visible (Uint8)
 *   - 1 byte: locked (Uint8)
 *   - 1 byte: blend mode index (Uint8)
 *   - 4 bytes: index (Uint32)
 *   - W*H*4 bytes: pixel data (RGBA Uint8ClampedArray)
 * - 4 bytes: palette color count (Uint32)
 * - For each palette color:
 *   - 4 bytes: RGBA (Uint8 * 4)
 * - 4 bytes: metadata JSON length (Uint32)
 * - N bytes: metadata JSON string
 */

const MAGIC = 0x50460001; // "PF\0\1"
const CURRENT_VERSION = 1;

export interface ExportOptions {
  scale?: number;
  backgroundColor?: RGBA | null; // null = transparent
}

// ─── Serialization ───

export function serializeProject(project: Project): ArrayBuffer {
  const { metadata, width, height, layers, palette } = project;

  // Pre-calculate buffer size
  let totalSize = 4 + 4 + 4 + 4; // magic + w + h + layerCount

  const layerBuffers: Array<{ nameBytes: Uint8Array; pixels: Uint8ClampedArray }> = [];
  for (const layer of layers) {
    const encoder = new TextEncoder();
    const nameBytes = encoder.encode(layer.name);
    const pixelSize = layer.width * layer.height * 4;
    const layerSize = 4 + nameBytes.length + 4 + 1 + 1 + 1 + 4 + pixelSize;
    totalSize += layerSize;
    layerBuffers.push({ nameBytes, pixels: layer.pixels });
  }

  // Palette
  const paletteSize = 4 + palette.length * 4; // count + colors
  totalSize += paletteSize;

  // Metadata JSON
  const metaJson = JSON.stringify(metadata);
  const metaBytes = new TextEncoder().encode(metaJson);
  totalSize += 4 + metaBytes.length;

  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  let offset = 0;

  // Magic
  view.setUint32(offset, MAGIC, true); offset += 4;
  view.setUint32(offset, width, true); offset += 4;
  view.setUint32(offset, height, true); offset += 4;
  view.setUint32(offset, layers.length, true); offset += 4;

  // Layers
  const blendModeIndex: Record<string, number> = {
    normal: 0, multiply: 1, screen: 2, overlay: 3,
    darken: 4, lighten: 5, color_dodge: 6, color_burn: 7,
    difference: 8, exclusion: 9,
  };

  for (let li = 0; li < layers.length; li++) {
    const layer = layers[li];
    const lb = layerBuffers[li];

    view.setUint32(offset, lb.nameBytes.length, true); offset += 4;
    new Uint8Array(buffer, offset, lb.nameBytes.length).set(lb.nameBytes); offset += lb.nameBytes.length;
    view.setUint32(offset, layer.opacity, true); offset += 4;
    view.setUint8(offset, layer.visible ? 1 : 0); offset += 1;
    view.setUint8(offset, layer.locked ? 1 : 0); offset += 1;
    view.setUint8(offset, blendModeIndex[layer.blendMode] ?? 0); offset += 1;
    view.setUint32(offset, layer.index, true); offset += 4;
    new Uint8Array(buffer, offset, lb.pixels.length).set(lb.pixels); offset += lb.pixels.length;
  }

  // Palette
  view.setUint32(offset, palette.length, true); offset += 4;
  for (const c of palette) {
    view.setUint8(offset, c.r); offset += 1;
    view.setUint8(offset, c.g); offset += 1;
    view.setUint8(offset, c.b); offset += 1;
    view.setUint8(offset, c.a); offset += 1;
  }

  // Metadata
  view.setUint32(offset, metaBytes.length, true); offset += 4;
  new Uint8Array(buffer, offset, metaBytes.length).set(metaBytes); offset += metaBytes.length;

  return buffer;
}

export function deserializeProject(buffer: ArrayBuffer): Project | null {
  const view = new DataView(buffer);
  let offset = 0;

  const magic = view.getUint32(offset, true); offset += 4;
  if (magic !== MAGIC) return null;

  const width = view.getUint32(offset, true); offset += 4;
  const height = view.getUint32(offset, true); offset += 4;
  const layerCount = view.getUint32(offset, true); offset += 4;

  const blendModes = [
    'normal', 'multiply', 'screen', 'overlay', 'darken',
    'lighten', 'color_dodge', 'color_burn', 'difference', 'exclusion',
  ];

  const layers: Layer[] = [];
  for (let i = 0; i < layerCount; i++) {
    const nameLen = view.getUint32(offset, true); offset += 4;
    const nameBytes = new Uint8Array(buffer, offset, nameLen);
    const name = new TextDecoder().decode(nameBytes);
    offset += nameLen;

    const opacity = view.getUint32(offset, true); offset += 4;
    const visible = view.getUint8(offset) === 1; offset += 1;
    const locked = view.getUint8(offset) === 1; offset += 1;
    const blendIdx = view.getUint8(offset); offset += 1;
    const index = view.getUint32(offset, true); offset += 4;

    const pixelLen = width * height * 4;
    const pixels = new Uint8ClampedArray(buffer, offset, pixelLen);
    offset += pixelLen;

    // Copy because we need our own buffer
    const pixelCopy = createPixelData(width, height);
    pixelCopy.set(pixels);

    layers.push({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      name,
      width,
      height,
      pixels: pixelCopy,
      opacity,
      visible,
      locked,
      blendMode: blendModes[blendIdx] as any ?? 'normal',
      index,
    });
  }

  // Palette
  const paletteCount = view.getUint32(offset, true); offset += 4;
  const palette: RGBA[] = [];
  for (let i = 0; i < paletteCount; i++) {
    palette.push({
      r: view.getUint8(offset),
      g: view.getUint8(offset + 1),
      b: view.getUint8(offset + 2),
      a: view.getUint8(offset + 3),
    });
    offset += 4;
  }

  // Metadata JSON
  const metaLen = view.getUint32(offset, true); offset += 4;
  const metaBytes = new Uint8Array(buffer, offset, metaLen);
  const metaStr = new TextDecoder().decode(metaBytes);
  const metadata = JSON.parse(metaStr);

  return {
    metadata: { ...metadata, version: CURRENT_VERSION },
    width,
    height,
    layers,
    palette,
    currentLayerId: layers[layers.length - 1]?.id ?? null,
  };
}

// ─── Export functions (use IPC to write files) ───

/**
 * Convert composite pixels to PNG blob for export.
 * Works in the renderer process. For saving to disk, use IPC.
 */
export async function pixelsToPNGBlob(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imageData = ctx.createImageData(width, height);
  imageData.data.set(pixels);
  ctx.putImageData(imageData, 0, 0);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), 'image/png');
  });
}

export async function pixelsToJPEGBlob(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  quality: number = 0.92,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Fill white background for JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  const imageData = ctx.createImageData(width, height);
  imageData.data.set(pixels);
  ctx.putImageData(imageData, 0, 0);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', quality);
  });
}
