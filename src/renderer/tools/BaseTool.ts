import type { ToolPointerEvent, ToolType, PixelData, Layer } from '@shared/types';
import { clonePixelData, setPixel, getPixelIndex } from '@shared/types';
import type { RGBA } from '@shared/types';

/**
 * BaseTool - Abstract class for all drawing tools.
 *
 * Each tool has isolated logic and communicates through:
 * - ToolPointerEvent for input
 * - A callback to modify pixels
 * - Push history entry callback
 *
 * Tools never mutate pixels directly during a stroke.
 * They provide the deltas, and the caller applies them.
 */
export interface ToolCallbacks {
  getLayer: () => Layer | null;
  getPrimaryColor: () => RGBA;
  getSecondaryColor: () => RGBA;
  getToolSize: () => number;
  getToolOpacity: () => number;
  pushHistory: (description: string) => void;
  markDirty: () => void;
  applyPixels: (layerId: string, pixels: PixelData, x: number, y: number, width: number, height: number) => void;
  getLayerPixels: (layerId: string) => PixelData | null;
  getAllLayerPixels: () => Array<{ layerId: string; pixels: PixelData }>;
  getSelection: () => { x: number; y: number; width: number; height: number; active: boolean };
  getCanvasSize: () => { width: number; height: number };
}

export abstract class BaseTool {
  abstract readonly type: ToolType;
  abstract readonly label: string;
  protected callbacks: ToolCallbacks | null = null;

  /** Whether this tool uses drag-to-draw (pencil, eraser, line, rect, ellipse) */
  protected isDrawing: boolean = false;

  setCallbacks(callbacks: ToolCallbacks): void {
    this.callbacks = callbacks;
  }

  /** Called when pointer goes down on the canvas. Return true if handled. */
  abstract onPointerDown(event: ToolPointerEvent): boolean;

  /** Called when pointer moves (during drag or hover). */
  abstract onPointerMove(event: ToolPointerEvent): void;

  /** Called when pointer is released. */
  abstract onPointerUp(event: ToolPointerEvent): void;

  /** Called when pointer leaves the canvas. */
  onPointerLeave(_event: ToolPointerEvent): void {
    this.isDrawing = false;
  }

  /** Get cursor style for this tool */
  getCursor(): string {
    return 'crosshair';
  }
}

// ─── Drawing Helpers ───

/** Darken a color by 20% for overlay rendering */
export function applyOpacity(color: RGBA, opacity: number): RGBA {
  return { ...color, a: Math.round((color.a * opacity) / 255) };
}

/** Draw a single pixel. When alpha < 255, blends with the existing pixel. */
export function putPixel(data: PixelData, x: number, y: number, width: number, height: number, color: RGBA): void {
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  const i = getPixelIndex(x, y, width);
  if (color.a >= 255) {
    data[i] = color.r;
    data[i + 1] = color.g;
    data[i + 2] = color.b;
    data[i + 3] = 255;
  } else if (color.a > 0) {
    // Alpha blend with existing pixel
    const srcA = color.a / 255;
    const dstA = data[i + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    data[i] = Math.round((color.r * srcA + data[i] * dstA * (1 - srcA)) / outA);
    data[i + 1] = Math.round((color.g * srcA + data[i + 1] * dstA * (1 - srcA)) / outA);
    data[i + 2] = Math.round((color.b * srcA + data[i + 2] * dstA * (1 - srcA)) / outA);
    data[i + 3] = Math.round(outA * 255);
  }
  // color.a === 0: do nothing
}

/** Draw a thick pixel (circle brush) */
export function putCircleBrush(
  data: PixelData, cx: number, cy: number, radius: number,
  width: number, height: number, color: RGBA,
): void {
  if (radius <= 1) {
    putPixel(data, cx, cy, width, height, color);
    return;
  }
  const r2 = radius * radius;
  const minX = Math.max(0, cx - radius);
  const maxX = Math.min(width - 1, cx + radius);
  const minY = Math.max(0, cy - radius);
  const maxY = Math.min(height - 1, cy + radius);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        putPixel(data, x, y, width, height, color);
      }
    }
  }
}

/** Bresenham line algorithm */
export function drawLine(
  data: PixelData, x0: number, y0: number, x1: number, y1: number,
  width: number, height: number, color: RGBA, brushSize: number = 1,
): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0, y = y0;

  while (true) {
    if (brushSize > 1) {
      putCircleBrush(data, x, y, Math.floor(brushSize / 2), width, height, color);
    } else {
      putPixel(data, x, y, width, height, color);
    }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

/** Draw rectangle outline */
export function drawRectOutline(
  data: PixelData, rx: number, ry: number, rw: number, rh: number,
  width: number, height: number, color: RGBA, brushSize: number = 1,
): void {
  const x1 = rx;
  const y1 = ry;
  const x2 = rx + rw - 1;
  const y2 = ry + rh - 1;
  drawLine(data, x1, y1, x2, y1, width, height, color, brushSize);
  drawLine(data, x2, y1, x2, y2, width, height, color, brushSize);
  drawLine(data, x2, y2, x1, y2, width, height, color, brushSize);
  drawLine(data, x1, y2, x1, y1, width, height, color, brushSize);
}

/** Draw filled rectangle */
export function drawRectFilled(
  data: PixelData, rx: number, ry: number, rw: number, rh: number,
  width: number, height: number, color: RGBA,
): void {
  const minX = Math.max(0, rx);
  const maxX = Math.min(width - 1, rx + rw - 1);
  const minY = Math.max(0, ry);
  const maxY = Math.min(height - 1, ry + rh - 1);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      putPixel(data, x, y, width, height, color);
    }
  }
}

/** Midpoint circle algorithm for ellipse */
export function drawEllipse(
  data: PixelData, cx: number, cy: number, rx: number, ry: number,
  width: number, height: number, color: RGBA, filled: boolean = false,
  brushSize: number = 1,
): void {
  if (filled) {
    // Scanline fill ellipse
    for (let y = Math.max(0, cy - ry); y <= Math.min(height - 1, cy + ry); y++) {
      const dy = y - cy;
      // Solve ellipse equation: (x/rx)^2 + (y/ry)^2 = 1
      const halfWidth = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
      const x1 = Math.max(0, cx - halfWidth);
      const x2 = Math.min(width - 1, cx + halfWidth);
      for (let x = x1; x <= x2; x++) {
        putPixel(data, x, y, width, height, color);
      }
    }
  } else {
    // Draw ellipse outline
    for (let angle = 0; angle < 360; angle += 1) {
      const rad = (angle * Math.PI) / 180;
      const x = Math.round(cx + rx * Math.cos(rad));
      const y = Math.round(cy + ry * Math.sin(rad));
      if (brushSize > 1) {
        putCircleBrush(data, x, y, Math.floor(brushSize / 2), width, height, color);
      } else {
        putPixel(data, x, y, width, height, color);
      }
    }
  }
}

/** Flood fill */
export function floodFill(
  data: PixelData, startX: number, startY: number,
  width: number, height: number, fillColor: RGBA,
): void {
  const targetR = data[(startY * width + startX) * 4];
  const targetG = data[(startY * width + startX) * 4 + 1];
  const targetB = data[(startY * width + startX) * 4 + 2];
  const targetA = data[(startY * width + startX) * 4 + 3];

  if (targetR === fillColor.r && targetG === fillColor.g && targetB === fillColor.b && targetA === fillColor.a) {
    return; // Already the fill color
  }

  // Use iterative stack-based flood fill
  const stack: Array<[number, number]> = [[startX, startY]];
  const visited = new Uint8Array(width * height);

  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    const idx = y * width + x;
    if (visited[idx]) continue;
    visited[idx] = 1;

    const pi = idx * 4;
    if (data[pi] !== targetR || data[pi + 1] !== targetG || data[pi + 2] !== targetB || data[pi + 3] !== targetA) continue;

    putPixel(data, x, y, width, height, fillColor);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}

/** Eraser - set pixels to transparent */
export function erasePixels(
  data: PixelData, x: number, y: number,
  width: number, height: number, brushSize: number,
): void {
  const transparent: RGBA = { r: 0, g: 0, b: 0, a: 0 };
  if (brushSize <= 1) {
    putPixel(data, x, y, width, height, transparent);
  } else {
    putCircleBrush(data, x, y, Math.floor(brushSize / 2), width, height, transparent);
  }
}
