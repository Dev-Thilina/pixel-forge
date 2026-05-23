import { BaseTool, drawEllipse, applyOpacity } from './BaseTool';
import type { ToolPointerEvent, ToolType, PixelData } from '@shared/types';
import { clonePixelData } from '@shared/types';

export class EllipseTool extends BaseTool {
  readonly type: ToolType = 'ellipse';
  readonly label = 'Ellipse';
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
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return;

    const cx = Math.round((this.startX + event.x) / 2);
    const cy = Math.round((this.startY + event.y) / 2);
    const rx = Math.round(Math.abs(event.x - this.startX) / 2);
    const ry = Math.round(Math.abs(event.y - this.startY) / 2);

    const tempPixels = clonePixelData(layerPixels);
    drawEllipse(tempPixels, cx, cy, rx, ry, canvasSize.width, canvasSize.height, color, this.filled);
    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    this.callbacks?.pushHistory(this.filled ? 'Filled Ellipse' : 'Ellipse');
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
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const cx = Math.round((this.startX + x) / 2);
    const cy = Math.round((this.startY + y) / 2);
    const rx = Math.round(Math.abs(x - this.startX) / 2);
    const ry = Math.round(Math.abs(y - this.startY) / 2);

    const preview = clonePixelData(snap.pixels);
    drawEllipse(preview, cx, cy, rx, ry, canvasSize.width, canvasSize.height, color, this.filled);
    this.callbacks?.applyPixels(layer.id, preview, 0, 0, canvasSize.width, canvasSize.height);
  }
}
