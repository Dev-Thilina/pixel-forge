import { BaseTool, drawRectOutline, drawRectFilled, applyOpacity } from './BaseTool';
import type { ToolPointerEvent, ToolType, PixelData } from '@shared/types';
import { clonePixelData } from '@shared/types';

export class RectangleTool extends BaseTool {
  readonly type: ToolType = 'rectangle';
  readonly label = 'Rectangle';
  protected isDrawing = false;
  private startX = 0;
  private startY = 0;
  private filled = false;
  private snapshots: Array<{ layerId: string; pixels: PixelData }> = [];

  onPointerDown(event: ToolPointerEvent): boolean {
    const layer = this.callbacks?.getLayer();
    if (!layer || layer.locked) return false;

    this.isDrawing = true;
    this.startX = event.x;
    this.startY = event.y;
    this.filled = false; // Could toggle with a button; default outline

    this.snapshots = this.callbacks?.getAllLayerPixels().map(s => ({
      layerId: s.layerId,
      pixels: clonePixelData(s.pixels),
    })) ?? [];
    return true;
  }

  onPointerMove(event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    this.drawPreview(event.x, event.y);
  }

  onPointerUp(event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;

    const layer = this.callbacks?.getLayer();
    if (!layer) return;

    const color = applyOpacity(
      this.callbacks?.getPrimaryColor() ?? { r: 0, g: 0, b: 0, a: 255 },
      this.callbacks?.getToolOpacity() ?? 255,
    );
    const size = this.callbacks?.getToolSize() ?? 1;
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return;

    const x = Math.min(this.startX, event.x);
    const y = Math.min(this.startY, event.y);
    const w = Math.abs(event.x - this.startX) + 1;
    const h = Math.abs(event.y - this.startY) + 1;

    const tempPixels = clonePixelData(layerPixels);
    if (this.filled) {
      drawRectFilled(tempPixels, x, y, w, h, canvasSize.width, canvasSize.height, color);
    } else {
      drawRectOutline(tempPixels, x, y, w, h, canvasSize.width, canvasSize.height, color, size);
    }
    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    this.callbacks?.pushHistory(this.filled ? 'Filled Rectangle' : 'Rectangle');
  }

  onPointerLeave(_event: ToolPointerEvent): void {
    this.isDrawing = false;
  }

  private drawPreview(x: number, y: number): void {
    const layer = this.callbacks?.getLayer();
    if (!layer) return;
    const snap = this.snapshots.find(s => s.layerId === layer.id);
    if (!snap) return;

    const color = applyOpacity(
      this.callbacks?.getPrimaryColor() ?? { r: 0, g: 0, b: 0, a: 255 },
      this.callbacks?.getToolOpacity() ?? 255,
    );
    const size = this.callbacks?.getToolSize() ?? 1;
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };

    const rx = Math.min(this.startX, x);
    const ry = Math.min(this.startY, y);
    const rw = Math.abs(x - this.startX) + 1;
    const rh = Math.abs(y - this.startY) + 1;

    const preview = clonePixelData(snap.pixels);
    if (this.filled) {
      drawRectFilled(preview, rx, ry, rw, rh, canvasSize.width, canvasSize.height, color);
    } else {
      drawRectOutline(preview, rx, ry, rw, rh, canvasSize.width, canvasSize.height, color, size);
    }
    this.callbacks?.applyPixels(layer.id, preview, 0, 0, canvasSize.width, canvasSize.height);
  }
}
