import { BaseTool, floodFill, applyOpacity } from './BaseTool';
import type { ToolPointerEvent, ToolType, PixelData } from '@shared/types';
import { clonePixelData } from '@shared/types';

export class FillTool extends BaseTool {
  readonly type: ToolType = 'fill';
  readonly label = 'Fill Bucket';
  private snapshots: Array<{ layerId: string; pixels: PixelData }> = [];

  onPointerDown(event: ToolPointerEvent): boolean {
    const layer = this.callbacks?.getLayer();
    if (!layer || layer.locked) return false;

    const color = applyOpacity(
      this.callbacks?.getPrimaryColor() ?? { r: 0, g: 0, b: 0, a: 255 },
      this.callbacks?.getToolOpacity() ?? 255,
    );
    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return true;

    this.snapshots = this.callbacks?.getAllLayerPixels().map(s => ({
      layerId: s.layerId,
      pixels: clonePixelData(s.pixels),
    })) ?? [];

    const tempPixels = clonePixelData(layerPixels);
    floodFill(tempPixels, event.x, event.y, canvasSize.width, canvasSize.height, color);
    this.callbacks?.applyPixels(layer.id, tempPixels, 0, 0, canvasSize.width, canvasSize.height);
    this.callbacks?.pushHistory('Fill');
    return true;
  }

  onPointerMove(_event: ToolPointerEvent): void {}
  onPointerUp(_event: ToolPointerEvent): void {}
}
