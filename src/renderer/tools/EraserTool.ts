import { BaseTool, erasePixels, drawLine } from './BaseTool';
import type { ToolPointerEvent, ToolType, PixelData } from '@shared/types';
import { clonePixelData } from '@shared/types';

export class EraserTool extends BaseTool {
  readonly type: ToolType = 'eraser';
  readonly label = 'Eraser';
  protected isDrawing = false;
  private lastX = 0;
  private lastY = 0;
  private snapshots: Array<{ layerId: string; pixels: PixelData }> = [];

  onPointerDown(event: ToolPointerEvent): boolean {
    const layer = this.callbacks?.getLayer();
    if (!layer || layer.locked) return false;

    this.isDrawing = true;
    this.lastX = event.x;
    this.lastY = event.y;

    this.snapshots = this.callbacks?.getAllLayerPixels().map(s => ({
      layerId: s.layerId,
      pixels: clonePixelData(s.pixels),
    })) ?? [];

    const size = this.callbacks?.getToolSize() ?? 1;
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return true;

    const tempPixels = clonePixelData(layerPixels);
    erasePixels(tempPixels, event.x, event.y, canvasSize.width, canvasSize.height, size);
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

    const tempPixels = clonePixelData(layerPixels);
    if (size > 1) {
      drawLine(tempPixels, this.lastX, this.lastY, event.x, event.y, canvasSize.width, canvasSize.height,
        { r: 0, g: 0, b: 0, a: 0 }, size);
    } else {
      drawLine(tempPixels, this.lastX, this.lastY, event.x, event.y, canvasSize.width, canvasSize.height,
        { r: 0, g: 0, b: 0, a: 0 });
    }
    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    this.lastX = event.x;
    this.lastY = event.y;
  }

  onPointerUp(_event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    this.callbacks?.pushHistory('Eraser stroke');
  }
}
