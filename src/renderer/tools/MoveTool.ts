import { BaseTool } from './BaseTool';
import type { ToolPointerEvent, ToolType, PixelData } from '@shared/types';
import { clonePixelData, getPixelIndex } from '@shared/types';
import { useSelectionStore } from '@renderer/stores/selectionStore';

/**
 * Move tool: moves the entire layer content or just the selected region.
 * When a selection is active, only the selected pixels are moved.
 */
export class MoveTool extends BaseTool {
  readonly type: ToolType = 'move';
  readonly label = 'Move';
  protected isDrawing = false;
  private startX = 0;
  private startY = 0;
  private snapshots: Array<{ layerId: string; pixels: PixelData }> = [];

  // Selection move state
  private isMovingSelection = false;
  private selectionStartX = 0;
  private selectionStartY = 0;
  private selectedPixels: PixelData | null = null;
  private selWidth = 0;
  private selHeight = 0;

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

    const selection = this.callbacks?.getSelection();
    if (selection && selection.active) {
      this.isMovingSelection = true;
      this.selectionStartX = selection.x;
      this.selectionStartY = selection.y;
      this.selWidth = selection.width;
      this.selHeight = selection.height;

      const snap = this.snapshots.find(s => s.layerId === layer.id);
      if (snap) {
        const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
        const { width } = canvasSize;
        this.selectedPixels = new Uint8ClampedArray(selection.width * selection.height * 4);
        for (let sy = 0; sy < selection.height; sy++) {
          for (let sx = 0; sx < selection.width; sx++) {
            const srcX = selection.x + sx;
            const srcY = selection.y + sy;
            if (srcX >= 0 && srcX < width && srcY >= 0 && srcY < canvasSize.height) {
              const srcI = getPixelIndex(srcX, srcY, width);
              const dstI = getPixelIndex(sx, sy, selection.width);
              this.selectedPixels[dstI] = snap.pixels[srcI];
              this.selectedPixels[dstI + 1] = snap.pixels[srcI + 1];
              this.selectedPixels[dstI + 2] = snap.pixels[srcI + 2];
              this.selectedPixels[dstI + 3] = snap.pixels[srcI + 3];
            }
          }
        }
      }
    } else {
      this.isMovingSelection = false;
      this.selectedPixels = null;
    }
    return true;
  }

  onPointerMove(event: ToolPointerEvent): void {
    if (!this.isDrawing) return;

    if (this.isMovingSelection) {
      this.moveSelectionContent(event.x - this.startX, event.y - this.startY);
    } else {
      this.shiftPixels(event.x - this.startX, event.y - this.startY);
    }
  }

  onPointerUp(_event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    this.isMovingSelection = false;
    this.selectedPixels = null;
    this.callbacks?.pushHistory('Move');
  }

  getCursor(): string {
    return 'move';
  }

  private moveSelectionContent(dx: number, dy: number): void {
    const layer = this.callbacks?.getLayer();
    if (!layer || !this.selectedPixels) return;
    const snap = this.snapshots.find(s => s.layerId === layer.id);
    if (!snap) return;

    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const { width, height } = canvasSize;

    // Start from snapshot, clear original selection area, paste at offset
    const newPixels = clonePixelData(snap.pixels);

    // Clear the original selection area
    for (let sy = 0; sy < this.selHeight; sy++) {
      for (let sx = 0; sx < this.selWidth; sx++) {
        const px = this.selectionStartX + sx;
        const py = this.selectionStartY + sy;
        if (px >= 0 && px < width && py >= 0 && py < height) {
          const i = getPixelIndex(px, py, width);
          newPixels[i] = 0;
          newPixels[i + 1] = 0;
          newPixels[i + 2] = 0;
          newPixels[i + 3] = 0;
        }
      }
    }

    // Paste selected pixels at the new position
    const dstX = this.selectionStartX + dx;
    const dstY = this.selectionStartY + dy;
    for (let sy = 0; sy < this.selHeight; sy++) {
      for (let sx = 0; sx < this.selWidth; sx++) {
        const px = dstX + sx;
        const py = dstY + sy;
        if (px >= 0 && px < width && py >= 0 && py < height) {
          const srcI = getPixelIndex(sx, sy, this.selWidth);
          const a = this.selectedPixels[srcI + 3];
          if (a > 0) {
            const dstI = getPixelIndex(px, py, width);
            newPixels[dstI] = this.selectedPixels[srcI];
            newPixels[dstI + 1] = this.selectedPixels[srcI + 1];
            newPixels[dstI + 2] = this.selectedPixels[srcI + 2];
            newPixels[dstI + 3] = a;
          }
        }
      }
    }

    this.callbacks?.applyPixels(layer.id, newPixels, 0, 0, width, height);

    // Move selection outline to follow the content
    useSelectionStore.getState().setSelection(dstX, dstY, this.selWidth, this.selHeight);
  }

  private shiftPixels(dx: number, dy: number): void {
    const layer = this.callbacks?.getLayer();
    if (!layer) return;
    const snap = this.snapshots.find(s => s.layerId === layer.id);
    if (!snap) return;

    const canvasSize = this.callbacks?.getCanvasSize() ?? { width: 64, height: 64 };
    const { width, height } = canvasSize;
    const newPixels = new Uint8ClampedArray(width * height * 4);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const srcX = x - dx;
        const srcY = y - dy;
        if (srcX >= 0 && srcX < width && srcY >= 0 && srcY < height) {
          const srcI = getPixelIndex(srcX, srcY, width);
          const dstI = getPixelIndex(x, y, width);
          newPixels[dstI] = snap.pixels[srcI];
          newPixels[dstI + 1] = snap.pixels[srcI + 1];
          newPixels[dstI + 2] = snap.pixels[srcI + 2];
          newPixels[dstI + 3] = snap.pixels[srcI + 3];
        }
      }
    }

    this.callbacks?.applyPixels(layer.id, newPixels, 0, 0, width, height);
  }
}
