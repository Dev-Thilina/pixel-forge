import { BaseTool, putCircleBrush, putPixel, drawLine, applyOpacity } from './BaseTool';
import type { ToolPointerEvent, ToolType, PixelData } from '@shared/types';
import { clonePixelData } from '@shared/types';

export class PencilTool extends BaseTool {
  readonly type: ToolType = 'pencil';
  readonly label = 'Pencil';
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

    // Save snapshot for undo
    this.snapshots = this.callbacks?.getAllLayerPixels().map(s => ({
      layerId: s.layerId,
      pixels: clonePixelData(s.pixels),
    })) ?? [];

    const size = this.callbacks?.getToolSize() ?? 1;
    const color = applyOpacity(
      this.callbacks?.getPrimaryColor() ?? { r: 0, g: 0, b: 0, a: 255 },
      this.callbacks?.getToolOpacity() ?? 255,
    );
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return true;

    const tempPixels = clonePixelData(layerPixels);
    if (size > 1) {
      putCircleBrush(tempPixels, event.x, event.y, Math.floor(size / 2), canvasSize.width, canvasSize.height, color);
    } else {
      putPixel(tempPixels, event.x, event.y, canvasSize.width, canvasSize.height, color);
    }
    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    return true;
  }

  onPointerMove(event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    const layer = this.callbacks?.getLayer();
    if (!layer) return;

    const size = this.callbacks?.getToolSize() ?? 1;
    const color = applyOpacity(
      this.callbacks?.getPrimaryColor() ?? { r: 0, g: 0, b: 0, a: 255 },
      this.callbacks?.getToolOpacity() ?? 255,
    );
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return;

    const tempPixels = clonePixelData(layerPixels);
    if (size > 1) {
      drawLine(tempPixels, this.lastX, this.lastY, event.x, event.y, canvasSize.width, canvasSize.height, color, size);
    } else {
      drawLine(tempPixels, this.lastX, this.lastY, event.x, event.y, canvasSize.width, canvasSize.height, color);
    }
    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    this.lastX = event.x;
    this.lastY = event.y;
  }

  onPointerUp(_event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    this.callbacks?.pushHistory('Pencil draw');
  }

  getCursor(): string {
    const size = this.callbacks?.getToolSize() ?? 1;
    return size > 1 ? 'crosshair' : 'crosshair';
  }
}
