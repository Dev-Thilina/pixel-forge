import { BaseTool, putPixel, applyOpacity } from './BaseTool';
import type { ToolPointerEvent, ToolType, PixelData, RGBA } from '@shared/types';
import { clonePixelData, getPixelIndex } from '@shared/types';
import { useColorStore } from '@renderer/stores/colorStore';

/**
 * ShadeTool: replaces pixels whose color falls within a selected palette range
 * with the adjacent color in that range.
 *
 * - Requires a shading range to be set in the color store (contiguous palette indices).
 * - Hold Alt to shade in reverse direction (darker).
 * - Works like a brush: click to shade single pixel, drag to shade a line.
 */
export class ShadeTool extends BaseTool {
  readonly type: ToolType = 'shade';
  readonly label = 'Shade';
  protected isDrawing = false;
  private lastX = 0;
  private lastY = 0;

  onPointerDown(event: ToolPointerEvent): boolean {
    const layer = this.callbacks?.getLayer();
    if (!layer || layer.locked) return false;

    const range = useColorStore.getState().shadingRange;
    if (!range) return false;

    this.isDrawing = true;
    this.lastX = event.x;
    this.lastY = event.y;

    const size = this.callbacks?.getToolSize() ?? 1;
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return true;

    const palette = useColorStore.getState().palette;
    const reverse = event.altKey;

    const tempPixels = clonePixelData(layerPixels);
    if (size > 1) {
      this.shadeCircleBrush(tempPixels, event.x, event.y, Math.floor(size / 2),
        canvasSize.width, canvasSize.height, palette, range, reverse);
    } else {
      this.shadePixel(tempPixels, event.x, event.y, canvasSize.width, canvasSize.height, palette, range, reverse);
    }
    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    return true;
  }

  onPointerMove(event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    const layer = this.callbacks?.getLayer();
    if (!layer) return;

    const size = this.callbacks?.getToolSize() ?? 1;
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return;

    const palette = useColorStore.getState().palette;
    const range = useColorStore.getState().shadingRange;
    if (!range) return;

    const reverse = event.altKey;
    const tempPixels = clonePixelData(layerPixels);

    this.shadeLine(tempPixels, this.lastX, this.lastY, event.x, event.y,
      canvasSize.width, canvasSize.height, palette, range, reverse, size);

    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    this.lastX = event.x;
    this.lastY = event.y;
  }

  onPointerUp(_event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    this.callbacks?.pushHistory('Shade');
  }

  getCursor(): string {
    return 'crosshair';
  }

  // ─── Private helpers ───

  /** Replace a single pixel if its color is in the shading range */
  private shadePixel(
    data: PixelData, x: number, y: number, width: number, height: number,
    palette: RGBA[], range: { start: number; end: number }, reverse: boolean,
  ): void {
    const newColor = this.getShadedColor(data, x, y, width, height, palette, range, reverse);
    if (newColor) {
      const opacity = this.callbacks?.getToolOpacity() ?? 255;
      putPixel(data, x, y, width, height, applyOpacity(newColor, opacity));
    }
  }

  /** Shade all pixels within a circle brush radius */
  private shadeCircleBrush(
    data: PixelData, cx: number, cy: number, radius: number,
    width: number, height: number, palette: RGBA[],
    range: { start: number; end: number }, reverse: boolean,
  ): void {
    const opacity = this.callbacks?.getToolOpacity() ?? 255;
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
          const newColor = this.getShadedColor(data, x, y, width, height, palette, range, reverse);
          if (newColor) {
            putPixel(data, x, y, width, height, applyOpacity(newColor, opacity));
          }
        }
      }
    }
  }

  /** Shade a Bresenham line from (x0,y0) to (x1,y1) */
  private shadeLine(
    data: PixelData, x0: number, y0: number, x1: number, y1: number,
    width: number, height: number, palette: RGBA[],
    range: { start: number; end: number }, reverse: boolean,
    brushSize: number,
  ): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0, y = y0;

    while (true) {
      if (brushSize > 1) {
        this.shadeCircleBrush(data, x, y, Math.floor(brushSize / 2),
          width, height, palette, range, reverse);
      } else {
        this.shadePixel(data, x, y, width, height, palette, range, reverse);
      }
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }

  /** Check if the pixel at (x,y) is in the shading range; return the adjacent color if so. */
  private getShadedColor(
    data: PixelData, x: number, y: number, width: number, height: number,
    palette: RGBA[], range: { start: number; end: number }, reverse: boolean,
  ): RGBA | null {
    if (x < 0 || x >= width || y < 0 || y >= height) return null;

    const pi = getPixelIndex(x, y, width);
    const r = data[pi];
    const g = data[pi + 1];
    const b = data[pi + 2];
    const a = data[pi + 3];

    const lo = Math.min(range.start, range.end);
    const hi = Math.max(range.start, range.end);

    for (let idx = lo; idx <= hi; idx++) {
      const pal = palette[idx];
      if (pal.r === r && pal.g === g && pal.b === b && pal.a === a) {
        const next = reverse ? idx - 1 : idx + 1;
        if (next >= lo && next <= hi) {
          return palette[next];
        }
        return null;
      }
    }
    return null;
  }
}
