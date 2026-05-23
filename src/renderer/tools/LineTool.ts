import { BaseTool, drawLine, applyOpacity } from './BaseTool';
import type { ToolPointerEvent, ToolType, PixelData } from '@shared/types';
import { clonePixelData } from '@shared/types';

export class LineTool extends BaseTool {
  readonly type: ToolType = 'line';
  readonly label = 'Line';
  protected isDrawing = false;
  private startX = 0;
  private startY = 0;
  private snapshots: Array<{ layerId: string; pixels: PixelData }> = [];
  private previewPixels: PixelData | null = null;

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
    const size = this.callbacks?.getToolSize() ?? 1;
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return;

    const tempPixels = clonePixelData(layerPixels);
    drawLine(tempPixels, this.startX, this.startY, event.x, event.y,
      canvasSize.width, canvasSize.height, color, size);
    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    this.callbacks?.pushHistory('Line');
    this.previewPixels = null;
  }

  onPointerLeave(_event: ToolPointerEvent): void {
    if (this.isDrawing) {
      this.isDrawing = false;
      this.previewPixels = null;
    }
  }

  private drawPreview(x: number, y: number): void {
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

    // Create a preview that shows the line on top of the original snapshot
    const snap = this.snapshots.find(s => s.layerId === layer.id);
    if (!snap) return;
    const preview = clonePixelData(snap.pixels);
    drawLine(preview, this.startX, this.startY, x, y, canvasSize.width, canvasSize.height, color, size);
    this.callbacks?.applyPixels(layer.id, preview, 0, 0, canvasSize.width, canvasSize.height);
  }
}
