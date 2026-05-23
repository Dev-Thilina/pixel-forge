import { BaseTool } from './BaseTool';
import type { ToolPointerEvent, ToolType } from '@shared/types';
import { getPixel } from '@shared/types';
import type { RGBA } from '@shared/types';
// Import stores directly (will be set up via init)
import { useColorStore } from '@renderer/stores/colorStore';

export class ColorPickerTool extends BaseTool {
  readonly type: ToolType = 'color_picker';
  readonly label = 'Color Picker';

  onPointerDown(event: ToolPointerEvent): boolean {
    const layer = this.callbacks?.getLayer();
    if (!layer) return false;

    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const layerPixels = this.callbacks?.getLayerPixels(layer.id);
    if (!layerPixels) return true;

    const x = Math.round(event.x);
    const y = Math.round(event.y);
    if (x < 0 || x >= canvasSize.width || y < 0 || y >= canvasSize.height) return true;

    const pixel = getPixel(layerPixels, x, y, canvasSize.width);
    const color: RGBA = { r: pixel.r, g: pixel.g, b: pixel.b, a: pixel.a };

    if (event.altKey) {
      useColorStore.getState().setSecondaryColor(color);
    } else {
      useColorStore.getState().setPrimaryColor(color);
    }
    return true;
  }

  onPointerMove(_event: ToolPointerEvent): void {}
  onPointerUp(_event: ToolPointerEvent): void {}

  getCursor(): string {
    return 'crosshair';
  }
}
